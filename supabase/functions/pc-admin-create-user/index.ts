// Supabase Edge Function: pc-admin-create-user (Prime Clothing).
// Lets a Prime Clothing admin create a customer or admin account from
// /admin/users. The caller's token is verified with Supabase Auth and checked
// with pc_is_admin(); the account is then created with the built-in
// SUPABASE_SERVICE_ROLE_KEY (never exposed to the browser).

import { createClient } from "npm:@supabase/supabase-js@2.120.0";

const ALLOWED_ORIGINS = new Set([
  "http://localhost:5174",
  "http://127.0.0.1:5174",
  "https://demo.primeclothing.lk",
  "https://primeclothing.lk",
  "https://www.primeclothing.lk",
  "https://prime-clothing.vercel.app",
]);

function cors(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.has(origin) ? origin : "https://demo.primeclothing.lk",
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

Deno.serve(async (req) => {
  const headers = cors(req);
  const json = (body: object, status = 200) =>
    new Response(JSON.stringify(body), { status, headers: { ...headers, "Content-Type": "application/json" } });

  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let body: {
    access_token?: string;
    email?: string;
    password?: string;
    full_name?: string;
    phone?: string | null;
    role?: string;
  };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const headerToken = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "").trim();
  const token = body.access_token?.trim() || headerToken;
  if (!token) return json({ error: "Sign in as a Prime Clothing admin to create users." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: "Server configuration error" }, 500);

  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData?.user) return json({ error: "Invalid or expired session" }, 401);

  const { data: isAdmin, error: adminError } = await userClient.rpc("pc_is_admin");
  if (adminError) return json({ error: "Could not check admin access" }, 500);
  if (isAdmin !== true) return json({ error: "Only Prime Clothing admins can create users" }, 403);

  const email = (body.email ?? "").trim().toLowerCase();
  const password = body.password ?? "";
  const fullName = (body.full_name ?? "").trim().slice(0, 120);
  const phone = (body.phone ?? "").toString().trim().slice(0, 30) || null;
  const role = body.role === "admin" ? "admin" : body.role === "customer" ? "customer" : null;

  if (!EMAIL_RE.test(email) || email.length > 254) return json({ error: "Enter a valid email address" }, 400);
  if (password.length < 8) return json({ error: "Password must be at least 8 characters" }, 400);
  if (password.length > 72) return json({ error: "Password must be 72 characters or fewer" }, 400);
  if (!fullName) return json({ error: "Enter the user's name" }, 400);
  if (!role) return json({ error: "Role must be customer or admin" }, 400);

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, phone },
  });
  if (createError || !created?.user) {
    const msg = createError?.message ?? "";
    if (/already|registered|exists/i.test(msg) || (createError as { code?: string })?.code === "email_exists") {
      return json({ error: "That email is already registered" }, 409);
    }
    console.error("[pc-admin-create-user] createUser", createError);
    return json({ error: msg || "Could not create the user" }, 400);
  }
  const newId = created.user.id;

  const { error: profileError } = await admin
    .from("pc_profiles")
    .upsert({ user_id: newId, full_name: fullName, phone, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (profileError) {
    console.error("[pc-admin-create-user] profile", profileError);
    await admin.auth.admin.deleteUser(newId);
    return json({ error: "Could not save the user's profile" }, 500);
  }

  if (role === "admin") {
    const { error: adminInsertError } = await admin
      .from("pc_admins")
      .upsert({ user_id: newId, note: `Created by ${userData.user.email ?? userData.user.id}` }, { onConflict: "user_id" });
    if (adminInsertError) {
      console.error("[pc-admin-create-user] admin", adminInsertError);
      await admin.auth.admin.deleteUser(newId);
      return json({ error: "Could not grant admin access" }, 500);
    }
  }

  return json({ user_id: newId, email, role });
});
