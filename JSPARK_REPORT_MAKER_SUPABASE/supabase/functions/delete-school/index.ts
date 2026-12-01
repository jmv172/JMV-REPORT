// Irreversible operation. Keep disabled until school owner has approved a tested process.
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

  const { confirmation } = await req.json();
  if (confirmation !== "DELETE MY SCHOOL") return Response.json({ error: "Explicit confirmation required" }, { status: 400 });

  // Deliberately does not delete auth users automatically. Export and retention policy
  // must be reviewed by the school before any destructive action is enabled.
  return Response.json({ error: "Deletion is intentionally disabled in this starter. Contact the project administrator after exporting records and reviewing retention obligations." }, { status: 403 });
});
