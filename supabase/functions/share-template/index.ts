import { createClient } from 'npm:@supabase/supabase-js@2';

const escapeHtml = (value: unknown) => String(value ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

const page = (status: number, message: string) => new Response(message, {
  status,
  headers: {
    'Content-Type': 'text/plain; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  },
});

const errorPage = (message: string, status = 404) => page(status, message);

Deno.serve(async (request) => {
  if (request.method !== 'GET') return errorPage('This link only supports viewing a template.', 405);

  const shareToken = new URL(request.url).searchParams.get('shareToken');
  if (!shareToken || !/^[0-9a-f-]{36}$/i.test(shareToken)) {
    return errorPage('The shared design link is missing or invalid.');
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
  if (!supabaseUrl || !serviceKey) return errorPage('The share page is not configured yet.', 503);

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: share, error: shareError } = await supabase
    .from('template_public_shares')
    .select('template_id')
    .eq('share_token', shareToken)
    .maybeSingle();

  if (shareError) {
    console.error('Template share token lookup failed:', shareError.message);
    return errorPage('This shared design could not be loaded right now.', 500);
  }
  if (!share) return errorPage('This shared design link is invalid or expired.');

  const { data: template, error } = await supabase
    .from('templates')
    .select('id, title, style, area_size, area_unit, estimated_budget, description, template_images(id, design_type, image_url)')
    .eq('id', share.template_id)
    .eq('is_active', true)
    .maybeSingle();

  if (error) {
    console.error('Template share lookup failed:', error.message);
    return errorPage('This template could not be loaded right now.', 500);
  }
  if (!template) return errorPage('This template is unavailable or no longer active.');

  const designTypes: Record<string, string> = {
    '2d_architecture': '2D Architecture',
    '3d_interior': '3D Interior',
    '3d_exterior': '3D Exterior',
  };
  const images = (template.template_images || []).filter((image: { image_url?: string }) =>
    typeof image.image_url === 'string' && /^https:\/\//i.test(image.image_url)
  );
  const title = escapeHtml(template.title || 'House design');
  const description = escapeHtml(template.description || 'View this house design shared from ameenArt.');
  const firstImage = images[0]?.image_url || '';
  const area = [template.area_size, template.area_unit].filter(Boolean).join(' ');
  const budget = Number(template.estimated_budget) > 0
    ? `Rs. ${Number(template.estimated_budget).toLocaleString('en-PK')}`
    : '';
  const details = escapeHtml([area, budget].filter(Boolean).join('  •  '));
  const gallery = images.length
    ? images.map((image: { design_type?: string; image_url: string }) => {
      const label = escapeHtml(designTypes[image.design_type || ''] || image.design_type || 'Design');
      const src = escapeHtml(image.image_url);
      return `<figure><img src="${src}" alt="${label} for ${title}" loading="lazy" /><figcaption>${label}</figcaption></figure>`;
    }).join('')
    : '<p class="empty">No design images are available for this template.</p>';
  const html = `<?xml version="1.0" encoding="utf-8"?>
<!DOCTYPE html>
<html xmlns="http://www.w3.org/1999/xhtml" lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${title} | ameenArt</title><meta name="description" content="${description}" />
<meta property="og:type" content="website" /><meta property="og:title" content="${title}" /><meta property="og:description" content="${description}" />
${firstImage ? `<meta property="og:image" content="${escapeHtml(firstImage)}" />` : ''}
<meta name="theme-color" content="#f8f3ec" /><style type="text/css">
*{box-sizing:border-box}body{margin:0;background:#f8f3ec;color:#38291f;font:16px system-ui,-apple-system,sans-serif}.wrap{max-width:900px;margin:0 auto;padding:24px 16px 48px}.brand{color:#704329;font-weight:800;letter-spacing:.04em;margin:4px 0 20px}.card{background:#fff;border:1px solid #e8ddd4;border-radius:18px;padding:20px;box-shadow:0 5px 18px #38291f14}h1{font-size:clamp(24px,5vw,36px);margin:0 0 8px}.details{color:#827469;margin:0 0 18px}.description{line-height:1.6;margin:0 0 20px}.gallery{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}figure{position:relative;margin:0;min-height:180px;overflow:hidden;border-radius:12px;background:#f0e9e3}img{display:block;width:100%;height:100%;min-height:220px;object-fit:cover}figcaption{position:absolute;left:0;right:0;bottom:0;padding:10px;color:#fff;font-weight:700;background:#2b1f17bf}.empty{color:#827469}
 </style></head><body><main class="wrap"><div class="brand">ameenArt</div><article class="card"><h1>${title}</h1><p class="details">${details || escapeHtml(`${template.style || ''} design`)}</p>${template.description ? `<p class="description">${description}</p>` : ''}<section class="gallery">${gallery}</section></article></main></body></html>`;

  const bucketName = 'template-public-shares';
  const { data: bucket } = await supabase.storage.getBucket(bucketName);
  if (!bucket) {
    const { error: createBucketError } = await supabase.storage.createBucket(bucketName, {
      public: true,
      allowedMimeTypes: ['application/xhtml+xml'],
      fileSizeLimit: 1024 * 1024,
    });
    if (createBucketError) {
      const { data: createdBucket } = await supabase.storage.getBucket(bucketName);
      if (!createdBucket?.public) {
        console.error('Template share bucket creation failed:', createBucketError.message);
        return errorPage('Public design sharing could not be initialized.', 500);
      }
    }
  } else if (!bucket.public) {
    return errorPage('Public design sharing storage is not configured.', 503);
  }

  const { error: bucketUpdateError } = await supabase.storage.updateBucket(bucketName, {
    public: true,
    allowedMimeTypes: ['application/xhtml+xml'],
    fileSizeLimit: 1024 * 1024,
  });
  if (bucketUpdateError) {
    console.error('Template share bucket configuration failed:', bucketUpdateError.message);
    return errorPage('Public design sharing storage could not be configured.', 500);
  }

  const objectPath = `${shareToken}.xhtml`;
  const { error: uploadError } = await supabase.storage
    .from(bucketName)
    .upload(objectPath, html, {
      contentType: 'application/xhtml+xml; charset=utf-8',
      cacheControl: '3600',
      upsert: true,
    });
  if (uploadError) {
    console.error('Template share page upload failed:', uploadError.message);
    return errorPage('This shared design page could not be published right now.', 500);
  }

  const { data: publicObject } = supabase.storage.from(bucketName).getPublicUrl(objectPath);
  return Response.redirect(publicObject.publicUrl, 302);
});
