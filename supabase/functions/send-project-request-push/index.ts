import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authorization = request.headers.get('Authorization');
    if (!authorization) return json({ error: 'Unauthorized' }, 401);

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) return json({ error: 'Unauthorized' }, 401);

    const { request_id: requestId } = await request.json();
    if (typeof requestId !== 'string') return json({ error: 'request_id is required' }, 400);

    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: project, error: projectError } = await admin
      .from('project_requests')
      .select('id, client_id, architect_id, payment_status, project_type, location, plot_area, floors, bedrooms, bathrooms, deadline, budget, description, requirements')
      .eq('id', requestId)
      .maybeSingle();

    if (projectError) throw projectError;
    const isAdmin = user.app_metadata?.role === 'admin';
    if (!project || (project.client_id !== user.id && !isAdmin)) return json({ error: 'Request not found' }, 404);
    if (project.payment_status !== 'approved') {
      return json({ error: 'The request is not approved for the architect yet.' }, 409);
    }

    const [{ data: clientProfile }, { data: tokens }, { data: settings }] = await Promise.all([
      admin.from('users').select('full_name, surname').eq('id', user.id).maybeSingle(),
      admin.from('expo_push_tokens').select('id, expo_push_token').eq('user_id', project.architect_id).eq('is_active', true),
      admin.from('user_settings').select('notifications').eq('user_id', project.architect_id).maybeSingle(),
    ]);

    const accountName = [
      clientProfile?.full_name || user.user_metadata?.full_name,
      clientProfile?.surname || user.user_metadata?.surname,
    ].filter(Boolean).join(' ');
    const clientName = accountName && !['client', 'a client', 'unknown'].includes(accountName.toLowerCase())
      ? accountName
      : user.email?.split('@')[0] || 'A client';
    const title = 'New Project Request';
    const body = `${clientName} has sent you a new ${project.project_type} project request.`;
    const data = {
      request_id: project.id,
      from: clientName,
      location: project.location,
      project_type: project.project_type,
      plot_area: project.plot_area,
      floors: project.floors,
      bedrooms: project.bedrooms,
      bathrooms: project.bathrooms,
      deadline: project.deadline,
      budget: project.budget,
      description: project.description,
      requirements: project.requirements,
      detail: project.requirements,
    };

    const { data: existingNotification, error: existingError } = await admin
      .from('notifications')
      .select('id')
      .eq('user_id', project.architect_id)
      .eq('type', 'project_request')
      .contains('data', { request_id: project.id })
      .maybeSingle();
    if (existingError) throw existingError;
    if (existingNotification) return json({ saved: true, already_sent: true, push_sent: 0 });

    const { error: notificationError } = await admin.from('notifications').insert({
      user_id: project.architect_id,
      type: 'project_request',
      title,
      body,
      data,
    });
    if (notificationError) throw notificationError;

    if (settings?.notifications === false || !tokens?.length) {
      return json({ saved: true, push_sent: 0 });
    }

    const messages = tokens.map(({ expo_push_token }) => ({
      to: expo_push_token,
      sound: 'custom_sound.wav',
      title,
      body,
      data: { type: 'project_request', request_id: project.id },
      channelId: 'custom-sound-channel',
    }));
    const invalidTokenIds: string[] = [];
    let pushSent = 0;
    for (let start = 0; start < messages.length; start += 100) {
      const batch = messages.slice(start, start + 100);
      const ticketResponse = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Accept-encoding': 'gzip, deflate', 'Content-Type': 'application/json' },
        body: JSON.stringify(batch),
      });
      const ticketBody = await ticketResponse.json();
      if (!ticketResponse.ok) throw new Error(`Expo Push API returned ${ticketResponse.status}`);
      (ticketBody.data || []).forEach((ticket: { status?: string; details?: { error?: string } }, index: number) => {
        if (ticket.status === 'ok') pushSent += 1;
        if (ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered') {
          invalidTokenIds.push(tokens[start + index].id);
        }
      });
    }
    if (invalidTokenIds.length) {
      await admin.from('expo_push_tokens').update({ is_active: false }).in('id', invalidTokenIds);
    }

    return json({ saved: true, push_sent: pushSent });
  } catch (error) {
    console.error('send-project-request-push failed:', error);
    return json({ error: error instanceof Error ? error.message : 'Unexpected error' }, 500);
  }
});

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}
