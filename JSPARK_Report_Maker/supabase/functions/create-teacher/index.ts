// Deploy with Supabase CLI or Dashboard Edge Functions.
// Required secrets: SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405, headers: cors });
  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
    const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return new Response("Unauthorized", { status: 401, headers: cors });

    const callerClient = createClient(url, anon, { global: { headers: { Authorization: authHeader } } });
    const { data: { user: caller }, error: callerError } = await callerClient.auth.getUser();
    if (callerError || !caller) return new Response("Unauthorized", { status: 401, headers: cors });

    const admin = createClient(url, service);
    const { data: dos, error: profileError } = await admin.from("profiles")
      .select("school_id,role").eq("id", caller.id).single();
    if (profileError || dos?.role !== "dos" || !dos.school_id)
      return new Response("Only the DOS can create teacher accounts.", { status: 403, headers: cors });

    const body = await req.json();
    const email = String(body.email || "").trim().toLowerCase();
    const full_name = String(body.full_name || "").trim();
    const password = String(body.password || "");
    if (!email || !full_name || password.length < 8)
      return new Response("Valid email, full name and password (at least 8 characters) are required.", { status: 400, headers: cors });

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { full_name }
    });
    if (createError || !created.user) throw createError || new Error("Could not create user");

    const { error: insertError } = await admin.from("profiles").insert({
      id: created.user.id, school_id: dos.school_id, full_name, email, role: "teacher"
    });
    if (insertError) {
      await admin.auth.admin.deleteUser(created.user.id);
      throw insertError;
    }
    return new Response(JSON.stringify({ success: true, user_id: created.user.id }), {
      headers: { ...cors, "Content-Type": "application/json" }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error?.message || "Internal error" }), {
      status: 400, headers: { ...cors, "Content-Type": "application/json" }
    });
  }
});
