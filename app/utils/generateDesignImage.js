import { supabase } from '../../Supabase';

export async function generateDesignImage(details) {
  const { data, error } = await supabase.functions.invoke('generate-design-image', {
    body: details,
  });

  if (error) {
    const message = error.context?.body?.error || error.message;
    throw new Error(message || 'Image generation service se rabta nahi ho saka.');
  }

  if (!data?.imageBase64) {
    throw new Error(data?.error || 'AI response mein image nahi mili.');
  }

  return `data:${data.mimeType || 'image/jpeg'};base64,${data.imageBase64}`;
}

