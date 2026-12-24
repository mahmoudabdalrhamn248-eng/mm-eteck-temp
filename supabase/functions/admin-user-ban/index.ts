import { createClient } from 'npm:@supabase/supabase-js@2';

const allowedOrigins = new Set([
  'http://127.0.0.1:5500',
  'http://localhost:5500',
  'http://127.0.0.1:5501',
  'http://localhost:5501',
  'https://mahmoudabdalrhamn248-eng.github.io'
]);

Deno.serve(async (request: Request) => {
  const origin = request.headers.get('origin') ?? '';
  const corsHeaders = {
    'Access-Control-Allow-Origin': allowedOrigins.has(origin) ? origin : 'null',
    'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin'
  };
  const respond = (status: number, body: Record<string, unknown>) =>
    new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return respond(405, { error: 'method_not_allowed' });
  if (!allowedOrigins.has(origin)) return respond(403, { error: 'origin_not_allowed' });

  const authorization = request.headers.get('Authorization');
  const projectUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!authorization) return respond(401, { error: 'authentication_required' });
  if (!projectUrl || !anonKey || !serviceRoleKey) {
    return respond(500, { error: 'server_configuration_error' });
  }

  const token = authorization.replace(/^Bearer\s+/i, '');
  const userClient = createClient(projectUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: authorization } }
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return respond(401, { error: 'authentication_required' });

  const { data: profile, error: profileError } = await userClient
    .from('profiles')
    .select('role')
    .eq('id', userData.user.id)
    .maybeSingle();
  if (profileError) return respond(500, { error: 'admin_check_failed' });
  if (profile?.role !== 'admin') return respond(403, { error: 'admin_required' });

  let body: { userId?: string; action?: 'ban' | 'unban' };
  try {
    body = await request.json();
  } catch {
    return respond(400, { error: 'invalid_request_body' });
  }

  if (!body.userId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.userId)) {
    return respond(400, { error: 'invalid_user_id' });
  }
  if (body.action !== 'ban' && body.action !== 'unban') {
    return respond(400, { error: 'invalid_action' });
  }
  if (body.userId === userData.user.id) return respond(400, { error: 'cannot_ban_self' });

  const serviceClient = createClient(projectUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data: targetProfile, error: targetProfileError } = await serviceClient
    .from('profiles')
    .select('role')
    .eq('id', body.userId)
    .maybeSingle();
  if (targetProfileError) {
    console.error('MMETECK: target profile lookup failed', {
      code: targetProfileError.code,
      message: targetProfileError.message
    });
    return respond(500, {
      error: 'target_check_failed',
      databaseErrorCode: targetProfileError.code ?? 'unknown'
    });
  }
  if (!targetProfile) return respond(404, { error: 'user_not_found' });
  if (targetProfile.role === 'admin') return respond(403, { error: 'cannot_ban_admin' });

  const { data: updatedUser, error: banError } = await serviceClient.auth.admin
    .updateUserById(body.userId, {
      ban_duration: body.action === 'ban' ? '876000h' : 'none'
    });
  if (banError) return respond(502, { error: 'ban_failed' });

  return respond(200, {
    success: true,
    action: body.action,
    bannedUntil: updatedUser.user?.banned_until ?? null
  });
});
