// Supabase Edge Function: pc-r2-upload (Prime Clothing).
// Issues short-lived presigned PUT URLs for the Cloudflare R2 bucket
// `primeclothing` (public at https://primeclothing.adastra.lk) and deletes
// objects on request. Same pattern as Prime Racing's r2-presign-upload, with two
// differences: the caller's token is verified with Supabase Auth (not just
// decoded), and access is checked with the pc_is_admin() database function.
//
// Secrets (Supabase dashboard > Edge Functions > Secrets):
//   PC_R2_ACCESS_KEY_ID      R2 API token access key id   (required)
//   PC_R2_SECRET_ACCESS_KEY  R2 API token secret          (required)
//   PC_R2_ACCOUNT_ID         Cloudflare account id        (optional, defaults below)
//   PC_R2_BUCKET             bucket name                  (optional, default primeclothing)
//   PC_R2_PUBLIC_BASE        public base URL              (optional, default https://primeclothing.adastra.lk)

import { createClient } from "npm:@supabase/supabase-js@2.120.0";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "npm:@aws-sdk/client-s3@3.600.0";
import { getSignedUrl } from "npm:@aws-sdk/s3-request-presigner@3.600.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const PRESIGN_TTL_SECONDS = 600; // 10 minutes
const DEFAULT_ACCOUNT_ID = "43ca94461757bf7ca6ba288c4bb08ab3";
const DEFAULT_BUCKET = "primeclothing";
const DEFAULT_PUBLIC_BASE = "https://primeclothing.adastra.lk";

const ALLOWED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png", "image/webp", "image/avif"]);
const ALLOWED_FOLDERS = new Set(["products", "categories", "banners"]);

function json(body: object, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function env(key: string, fallback?: string): string | null {
  const v = Deno.env.get(key)?.trim();
  return v || fallback || null;
}

function sanitizeSlug(slug: string): string | null {
  const s = slug.trim().toLowerCase();
  if (!s || s.length > 80 || !/^[a-z0-9][a-z0-9-]*$/.test(s)) return null;
  return s;
}

function sanitizeFilename(filename: string): string {
  const base = filename.split(/[/\\]/).pop() ?? "image";
  return base.replace(/[^a-z0-9.]/gi, "-").toLowerCase().slice(-80) || "image.webp";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  let body: {
    action?: "upload" | "delete";
    access_token?: string;
    folder?: string;
    slug?: string;
    filename?: string;
    contentType?: string;
    contentLength?: number;
    key?: string;
  };
  try {
    body = await req.json();
  } catch {
    return json({ error: "Invalid JSON body" }, 400);
  }

  const headerToken = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "").trim();
  const token = body.access_token?.trim() || headerToken;
  if (!token) return json({ error: "Sign in as a Prime Clothing admin to upload images." }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !anonKey) return json({ error: "Server configuration error" }, 500);

  // Verify the token with Supabase Auth, then ask the database whether this user is a pc admin.
  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData?.user) return json({ error: "Invalid or expired session" }, 401);

  const { data: isAdmin, error: adminError } = await userClient.rpc("pc_is_admin");
  if (adminError) return json({ error: "Could not check admin access" }, 500);
  if (isAdmin !== true) return json({ error: "Only Prime Clothing admins can manage images" }, 403);

  const accountId = env("PC_R2_ACCOUNT_ID", DEFAULT_ACCOUNT_ID);
  const accessKeyId = env("PC_R2_ACCESS_KEY_ID");
  const secretAccessKey = env("PC_R2_SECRET_ACCESS_KEY");
  const bucket = env("PC_R2_BUCKET", DEFAULT_BUCKET);
  const publicBase = (env("PC_R2_PUBLIC_BASE", DEFAULT_PUBLIC_BASE) ?? "").replace(/\/$/, "");
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicBase) {
    return json({ error: "R2 is not configured on the server (set PC_R2_ACCESS_KEY_ID and PC_R2_SECRET_ACCESS_KEY)" }, 500);
  }

  const s3 = new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId, secretAccessKey },
  });

  if (body.action === "delete") {
    const key = (body.key ?? "").trim();
    if (!/^(products|categories|banners)\/[a-z0-9][a-z0-9-]*\/[a-z0-9.-]+$/.test(key)) {
      return json({ error: "Invalid key" }, 400);
    }
    try {
      await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
    } catch (err) {
      console.error("[pc-r2-upload] delete", err);
      return json({ error: "Failed to delete image" }, 500);
    }
    return json({ deleted: key });
  }

  const folder = (body.folder ?? "products").trim().toLowerCase();
  if (!ALLOWED_FOLDERS.has(folder)) return json({ error: "folder must be products, categories or banners" }, 400);
  const slug = sanitizeSlug(body.slug ?? "");
  if (!slug) return json({ error: "Invalid slug" }, 400);
  const contentType = (body.contentType ?? "").toLowerCase();
  if (!ALLOWED_TYPES.has(contentType)) return json({ error: "Unsupported image type" }, 400);
  const contentLength = Number(body.contentLength ?? 0);
  if (!Number.isFinite(contentLength) || contentLength <= 0 || contentLength > MAX_BYTES) {
    return json({ error: "File must be between 1 byte and 5 MB" }, 400);
  }

  const key = `${folder}/${slug}/${Date.now()}-${sanitizeFilename(body.filename ?? "image.webp")}`;
  let uploadUrl: string;
  try {
    uploadUrl = await getSignedUrl(
      s3,
      new PutObjectCommand({
        Bucket: bucket,
        Key: key,
        ContentType: contentType,
        ContentLength: contentLength,
      }),
      { expiresIn: PRESIGN_TTL_SECONDS },
    );
  } catch (err) {
    console.error("[pc-r2-upload] presign", err);
    return json({ error: "Failed to create upload URL" }, 500);
  }

  return json({ uploadUrl, publicUrl: `${publicBase}/${key}`, key });
});
