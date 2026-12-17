import { createClient } from 'npm:@supabase/supabase-js@2';
import { PDFDocument } from 'npm:pdf-lib@1.17.1';

const errorResponse = (message: string, status = 404) => new Response(message, {
  status,
  headers: {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  },
});

const contentTypeFor = (response: Response, imageUrl: string) => {
  const responseType = response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (responseType === 'image/jpeg' || responseType === 'image/jpg') return 'jpg';
  if (responseType === 'image/png') return 'png';

  const extension = new URL(imageUrl).pathname.split('.').pop()?.toLowerCase();
  if (extension === 'jpg' || extension === 'jpeg') return 'jpg';
  if (extension === 'png') return 'png';
  return null;
};

Deno.serve(async (request) => {
  if (request.method !== 'GET') return errorResponse('This link only supports viewing a template.', 405);

  const params = new URL(request.url).searchParams;
  const shareToken = params.get('shareToken');
  const linkedTemplateId = params.get('templateId');
  if ((!shareToken && !linkedTemplateId) ||
      (shareToken && !/^[0-9a-f-]{36}$/i.test(shareToken)) ||
      (linkedTemplateId && !/^[0-9a-f-]{36}$/i.test(linkedTemplateId))) {
    return errorResponse('The shared design link is missing or invalid.');
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  let serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!serviceKey) {
    try {
      const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
      serviceKey = keys.default || Object.values(keys)[0] as string | undefined;
    } catch {
      serviceKey = undefined;
    }
  }
  if (!supabaseUrl || !serviceKey) return errorResponse('The share page is not configured yet.', 503);

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  let templateId: string | null = null;
  if (shareToken) {
    const { data: share, error: shareError } = await supabase
      .from('template_public_shares')
      .select('template_id')
      .eq('share_token', shareToken)
      .maybeSingle();

    if (shareError) {
      console.error('Template share token lookup failed:', shareError.message);
      return errorResponse('This shared design could not be loaded right now.', 500);
    }
    templateId = share?.template_id || null;
  } else if (linkedTemplateId) {
    // Older shared links used a templateId parameter. Keep them working only
    // when that template has an existing public-share record.
    const { data: share, error: shareError } = await supabase
      .from('template_public_shares')
      .select('template_id')
      .eq('template_id', linkedTemplateId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (shareError) {
      console.error('Legacy template share lookup failed:', shareError.message);
      return errorResponse('This shared design could not be loaded right now.', 500);
    }
    templateId = share?.template_id || null;
  }
  if (!templateId) return errorResponse('This shared design link is invalid or expired.');

  const { data: template, error } = await supabase
    .from('templates')
    .select('id, template_images(id, design_type, image_url)')
    .eq('id', templateId)
    .eq('is_active', true)
    .maybeSingle();

  if (error) {
    console.error('Template share lookup failed:', error.message);
    return errorResponse('This template could not be loaded right now.', 500);
  }
  if (!template) return errorResponse('This template is unavailable or no longer active.');

  const typeOrder: Record<string, number> = {
    '2d_architecture': 0,
    '3d_interior': 1,
    '3d_exterior': 2,
  };
  const expectedHost = new URL(supabaseUrl).hostname;
  const images = (template.template_images || [])
    .filter((image: { design_type?: string; image_url?: string }) =>
      Object.hasOwn(typeOrder, image.design_type || '') && typeof image.image_url === 'string'
    )
    .sort((a: { design_type: string }, b: { design_type: string }) =>
      typeOrder[a.design_type] - typeOrder[b.design_type]
    );

  if (!images.length) return errorResponse('This template has no shareable design images.');

  const pdf = await PDFDocument.create();
  for (const image of images) {
    let imageUrl: URL;
    try {
      imageUrl = new URL(image.image_url);
    } catch {
      continue;
    }
    if (imageUrl.protocol !== 'https:' || imageUrl.hostname !== expectedHost) continue;

    const imageResponse = await fetch(imageUrl);
    if (!imageResponse.ok) {
      console.error('Shared design image could not be fetched:', imageResponse.status);
      continue;
    }
    const imageType = contentTypeFor(imageResponse, image.image_url);
    if (!imageType) {
      console.error('Unsupported image type in shared design:', imageResponse.headers.get('content-type'));
      continue;
    }

    const imageBytes = new Uint8Array(await imageResponse.arrayBuffer());
    if (!imageBytes.length || imageBytes.length > 15 * 1024 * 1024) continue;
    const embedded = imageType === 'jpg'
      ? await pdf.embedJpg(imageBytes)
      : await pdf.embedPng(imageBytes);

    const maxPageDimension = 1440;
    const scale = Math.min(1, maxPageDimension / Math.max(embedded.width, embedded.height));
    const pageWidth = embedded.width * scale;
    const pageHeight = embedded.height * scale;
    const page = pdf.addPage([pageWidth, pageHeight]);
    page.drawImage(embedded, { x: 0, y: 0, width: pageWidth, height: pageHeight });
  }

  if (!pdf.getPageCount()) return errorResponse('The design images could not be opened.');

  const pdfBytes = await pdf.save();
  const bucketName = 'template-public-shares';
  const { data: bucket } = await supabase.storage.getBucket(bucketName);
  if (!bucket) {
    const { error: createBucketError } = await supabase.storage.createBucket(bucketName, {
      public: true,
      allowedMimeTypes: ['application/pdf'],
      fileSizeLimit: 50 * 1024 * 1024,
    });
    if (createBucketError) {
      const { data: createdBucket } = await supabase.storage.getBucket(bucketName);
      if (!createdBucket?.public) {
        console.error('Template share bucket creation failed:', createBucketError.message);
        return errorResponse('Public design sharing could not be initialized.', 500);
      }
    }
  }

  const { error: bucketUpdateError } = await supabase.storage.updateBucket(bucketName, {
    public: true,
    allowedMimeTypes: ['application/pdf'],
    fileSizeLimit: 50 * 1024 * 1024,
  });
  if (bucketUpdateError) {
    console.error('Template share bucket configuration failed:', bucketUpdateError.message);
    return errorResponse('Public design sharing storage could not be configured.', 500);
  }

  const objectPath = `${shareToken}.pdf`;
  const { error: uploadError } = await supabase.storage
    .from(bucketName)
    .upload(objectPath, pdfBytes, {
      contentType: 'application/pdf',
      cacheControl: '3600',
      upsert: true,
    });
  if (uploadError) {
    console.error('Template share PDF upload failed:', uploadError.message);
    return errorResponse('This shared design could not be published right now.', 500);
  }

  const { data: publicObject } = supabase.storage.from(bucketName).getPublicUrl(objectPath);
  return Response.redirect(publicObject.publicUrl, 302);
});
