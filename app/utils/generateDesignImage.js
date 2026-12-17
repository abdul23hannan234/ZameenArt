import { supabase } from '../../Supabase';

export async function generateDesignImage(details) {
  const { data, error } = await supabase.functions.invoke('generate-design-image', {
    body: details,
  });

  if (error) {
    let message = error.message;
    const response = error.context;
    if (response && typeof response.clone === 'function') {
      try {
        const body = await response.clone().json();
        message = body?.error || body?.message || message;
      } catch {
        // Keep the SDK message if the response body isn't JSON.
      }
    } else if (response?.body?.error) {
      message = response.body.error;
    }
    throw new Error(message || 'Image generation service se rabta nahi ho saka.');
  }

  if (!Array.isArray(data?.images) || !data.images.length) {
    throw new Error(data?.error || 'AI response mein image nahi mili.');
  }

  return data.images.map((image) => ({
    type: image.type,
    uri: `data:${image.mimeType || 'image/jpeg'};base64,${image.imageBase64}`,
  }));
}

export async function saveGeneratedDesign({ userId, designId, images }) {
  if (!Array.isArray(images) || !images.length) throw new Error('Generated images are missing.');
  const storedImages = [];
  for (const image of images) {
    const [dataUrl, base64] = String(image.uri || '').split(',');
    if (!dataUrl || !base64) throw new Error('Generated image data is invalid.');
    const mimeType = dataUrl.match(/^data:([^;]+);base64$/)?.[1] || 'image/jpeg';
    const binary = globalThis.atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
    const path = `${userId}/${designId}-${image.type}.jpg`;
    const { error: uploadError } = await supabase.storage.from('ai-designs').upload(path, bytes, { contentType: mimeType, upsert: true });
    if (uploadError) throw uploadError;
    storedImages.push({ type: image.type, path });
  }

  const { error: updateError } = await supabase
    .from('ai_generated_designs')
    .update({ generated_design_url: storedImages[0].path, generated_design_urls: storedImages, status: 'completed' })
    .eq('id', designId)
    .eq('user_id', userId);
  if (updateError) throw updateError;

  return storedImages;
}

