// Deploy as a Supabase Edge Function.
// Requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server-side function secrets.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  const url = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const authHeader = req.headers.get("Authorization") || "";
  const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } } });
  const { data: { user } } = await userClient.auth.getUser();
  if (!user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const admin = createClient(url, serviceKey);
  const { data: actor } = await admin.from("profiles").select("school_id,role,active").eq("id", user.id).single();
  if (!actor || actor.role !== "dos" || !actor.active) return Response.json({ error: "DOS access required" }, { status: 403 });

  const body = await req.json();
  const email = String(body.email || "").trim();
  const password = String(body.password || "");
  const full_name = String(body.full_name || "").trim();
  if (!email || password.length < 12 || !full_name) return Response.json({ error: "Provide email, full name and a password of at least 12 characters." }, { status: 400 });

  const { data: created, error: createError } = await admin.auth.admin.createUser({ email, password, email_confirm: false });
  if (createError || !created.user) return Response.json({ error: createError?.message || "Could not create user" }, { status: 400 });

  const { error: profileError } = await admin.from("profiles").insert({
    id: created.user.id, school_id: actor.school_id, full_name, role: "teacher"
  });
  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    return Response.json({ error: profileError.message }, { status: 400 });
  }
  return Response.json({ user_id: created.user.id, message: "Teacher account created. Complete email verification before sign-in." });
});
