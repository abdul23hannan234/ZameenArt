import { supabase } from '../../Supabase';

export async function reviseDesignImage({ designId, imageType, designContext, conversation }) {
  const { data, error } = await supabase.functions.invoke('revise-design-image', {
    body: { designId, imageType, designContext, conversation },
  });

  if (error) {
    let message = error.message;
    const response = error.context;
    if (response && typeof response.clone === 'function') {
      try {
        const body = await response.clone().json();
        message = body?.error || body?.message || message;
      } catch {
        // Keep the SDK message when the response body isn't JSON.
      }
    }
    throw new Error(message || 'Could not create a revised image.');
  }

  if (!data?.uri || !data?.path) throw new Error(data?.error || 'The revised image was not returned.');
  return data;
}
