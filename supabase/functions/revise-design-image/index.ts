import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { ...corsHeaders, 'Content-Type': 'application/json' },
});

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL');
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
    const openAiKey = Deno.env.get('OPENAI_API_KEY');
    const authorization = request.headers.get('Authorization');
    if (!supabaseUrl || !anonKey) return json({ error: 'Supabase function configuration is incomplete.' }, 503);
    if (!authorization) return json({ error: 'Please sign in before revising a design.' }, 401);
    if (!openAiKey) return json({ error: 'Image generation is not configured yet.' }, 503);

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return json({ error: 'Session expired. Please sign in again.' }, 401);

    const body = await request.json();
    const designId = String(body?.designId || '');
    const imageType = String(body?.imageType || '');
    if (!designId || !['floor_plan', 'interior', 'exterior'].includes(imageType)) {
      return json({ error: 'A valid design and image type are required.' }, 400);
    }

    const { data: design, error: designError } = await userClient
      .from('ai_generated_designs')
      .select('description, area_size, bedroom, washroom, kitchen, lounge, drawing_room, estimated_budget, generated_design_url, generated_design_urls')
      .eq('id', designId)
      .eq('user_id', user.id)
      .single();
    if (designError || !design) return json({ error: 'Design not found or you do not have access to it.' }, 404);
    const previousImages = Array.isArray(design.generated_design_urls) && design.generated_design_urls.length
      ? design.generated_design_urls
      : design.generated_design_url ? [{ type: 'floor_plan', path: design.generated_design_url }] : [];
    const conversation = (Array.isArray(body?.conversation) ? body.conversation : [])
      .slice(-12)
      .map((item) => ({
        role: item?.role === 'assistant' ? 'assistant' : 'user',
        content: String(item?.content || '').trim().slice(0, 1500),
      }))
      .filter((item) => item.content);
    if (!conversation.some((item) => item.role === 'user')) {
      return json({ error: 'Tell the AI what you want changed before generating a revised image.' }, 400);
    }

    const { data: quota, error: quotaError } = await userClient.rpc('claim_ai_design_chat_image');
    if (quotaError) {
      console.error('AI design revision quota check failed:', quotaError.message);
      return json({ error: 'Chat image limit is not configured. Run the chat image limit SQL migration, then try again.' }, 503);
    }
    if (!quota?.allowed) {
      const retryMinutes = Math.max(1, Math.ceil(Number(quota?.retry_after_seconds || 0) / 60));
      const retryHours = Math.floor(retryMinutes / 60);
      const remainingMinutes = retryMinutes % 60;
      const waitText = retryHours ? `${retryHours} hour(s) ${remainingMinutes} minute(s)` : `${retryMinutes} minute(s)`;
      return json({ error: `Chat can create one revised image every 24 hours. Try again in about ${waitText}.` }, 429);
    }

    const designContext = body?.designContext && typeof body.designContext === 'object'
      ? JSON.stringify(body.designContext).slice(0, 5000)
      : '{}';
    const prompt = [
      `Create exactly one revised architectural ${imageType.replace('_', ' ')} image.`,
      'Follow the original homeowner brief and the changes requested in the conversation. Preserve all original room counts, floor count, plot dimensions, budget, and style unless the user clearly asks to change a specific requirement.',
      'Make the result practical, visually clear, and suitable as a revised concept. Do not create a collage or multiple alternatives. Return one image only.',
      `Original design brief: ${String(design.description || '').slice(0, 5000)}`,
      `Saved design details: ${designContext}`,
      `Room counts: bedrooms ${design.bedroom ?? 'unspecified'}, washrooms ${design.washroom ?? 'unspecified'}, kitchens ${design.kitchen ?? 'unspecified'}, lounges ${design.lounge ?? 'unspecified'}, drawing rooms ${design.drawing_room ?? 'unspecified'}.`,
      `Plot area: ${design.area_size ?? 'unspecified'} square feet. Budget: ${design.estimated_budget ?? 'unspecified'} PKR.`,
      `Requested changes from this chat: ${JSON.stringify(conversation)}`,
    ].join('\n\n');

    const imageResponse = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { Authorization: `Bearer ${openAiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'gpt-image-2.6-sunburst', prompt, n: 1, quality: 'high', size: '1024x1536', output_format: 'jpeg' }),
    });
    const result = await imageResponse.json().catch(() => ({}));
    if (!imageResponse.ok) {
      console.error('OpenAI revised image generation failed:', imageResponse.status, result?.error?.code);
      return json({ error: result?.error?.message || 'Could not generate the revised image.' }, 502);
    }
    const imageBase64 = result?.data?.[0]?.b64_json;
    if (!imageBase64) return json({ error: 'The image service returned no image.' }, 502);

    const binary = atob(imageBase64);
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    const path = `${user.id}/${designId}-revision-${crypto.randomUUID()}.jpg`;
    const { error: uploadError } = await userClient.storage.from('ai-designs').upload(path, bytes, {
      contentType: 'image/jpeg',
      upsert: false,
    });
    if (uploadError) throw uploadError;

    const revisedEntry = { type: imageType, path, revision: true };
    const { data: savedDesign, error: updateError } = await userClient
      .from('ai_generated_designs')
      .update({ generated_design_urls: [...previousImages, revisedEntry], status: 'completed' })
      .eq('id', designId)
      .eq('user_id', user.id)
      .select('id')
      .maybeSingle();
    if (updateError) throw updateError;
    if (!savedDesign) return json({ error: 'Could not save the revised image to this design.' }, 409);

    const { data: signed, error: signedError } = await userClient.storage.from('ai-designs').createSignedUrl(path, 3600);
    if (signedError || !signed?.signedUrl) throw signedError || new Error('Could not create a secure image link.');
    const { data: chatMessage, error: historyError } = await userClient.from('ai_design_chat_messages').insert({
      design_id: designId,
      user_id: user.id,
      role: 'assistant',
      content: `Created and saved one revised ${imageType.replace('_', ' ')} image using your original requirements and chat changes.`,
      image_path: path,
    }).select('id').single();
    if (historyError) throw historyError;
    return json({ path, uri: signed.signedUrl, type: imageType, revision: true, chatMessageId: chatMessage.id });
  } catch (error) {
    console.error('Revised design image failed:', error?.message || error);
    return json({ error: error instanceof Error ? error.message : 'Unexpected image generation error.' }, 500);
  }
});
