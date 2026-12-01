import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...cors, 'Content-Type': 'application/json' },
});

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const anon = Deno.env.get('SUPABASE_ANON_KEY')!;
    const service = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Sign-in required' }, 401);

    const callerClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: authData, error: authError } = await callerClient.auth.getUser();
    if (authError || !authData.user) return json({ error: 'Invalid session' }, 401);

    const admin = createClient(url, service, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data: callerProfile, error: profileError } = await admin
      .from('profiles').select('id, school_id, role').eq('id', authData.user.id).single();
    if (profileError || callerProfile?.role !== 'dos' || !callerProfile.school_id) {
      return json({ error: 'Only the DOS can create teacher accounts' }, 403);
    }

    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const full_name = String(body.full_name || '').trim();
    if (!email || !email.includes('@') || password.length < 8 || !full_name) {
      return json({ error: 'Enter a valid email, full name and password of at least 8 characters' }, 400);
    }

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email, password, email_confirm: false, user_metadata: { full_name },
    });
    if (createError || !created.user) return json({ error: createError?.message || 'Could not create user' }, 400);

    const { error: insertError } = await admin.from('profiles').insert({
      id: created.user.id, school_id: callerProfile.school_id, full_name, role: 'teacher',
    });
    if (insertError) {
      await admin.auth.admin.deleteUser(created.user.id);
      return json({ error: `Profile creation failed: ${insertError.message}` }, 400);
    }
    return json({ success: true, teacher_id: created.user.id });
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : 'Unexpected server error' }, 500);
  }
});
