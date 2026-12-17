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
    if (!authorization) return json({ error: 'Please sign in to use AI chat.' }, 401);
    if (!openAiKey) return json({ error: 'AI chat is not configured yet.' }, 503);

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return json({ error: 'Session expired. Please sign in again.' }, 401);

    const body = await request.json();
    const messages = Array.isArray(body?.messages) ? body.messages.slice(-21) : [];
    if (!messages.length || messages.length > 21) return json({ error: 'A valid chat history is required.' }, 400);
    const safeMessages = messages.map((message) => ({
      role: ['system', 'user', 'assistant'].includes(message?.role) ? message.role : 'user',
      content: String(message?.content || '').slice(0, 6000),
    }));

    const aiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${openAiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: Deno.env.get('OPENAI_CHAT_MODEL') || 'gpt-4o-mini',
        messages: safeMessages,
        temperature: 0.7,
        max_tokens: 900,
      }),
    });
    const result = await aiResponse.json();
    if (!aiResponse.ok) {
      console.error('OpenAI chat request failed:', result?.error?.message || aiResponse.status);
      return json({ error: 'AI chat could not generate a reply. Please try again.' }, 502);
    }
    const reply = String(result?.choices?.[0]?.message?.content || '').trim();
    return json({ reply: reply || 'Sorry, I could not generate a response.' });
  } catch (error) {
    console.error('AI chat error:', error?.message || error);
    return json({ error: 'AI chat failed. Please try again.' }, 500);
  }
});
