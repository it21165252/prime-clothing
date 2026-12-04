import { getSupabase } from './supabase';
import { prepareImageForUpload } from './prepareImageForUpload';
import { R2_UPLOAD_FUNCTION } from '../config/r2';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

type PresignResponse = { uploadUrl?: string; publicUrl?: string; key?: string; error?: string };

async function accessToken(): Promise<string> {
  const { data } = await getSupabase().auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Sign in as a Prime Clothing admin to upload images.');
  return token;
}

async function invoke<T>(body: Record<string, unknown>): Promise<T> {
  const token = await accessToken();
  const { data, error } = await getSupabase().functions.invoke<T & { error?: string }>(R2_UPLOAD_FUNCTION, {
    body: { ...body, access_token: token },
  });
  if (error) {
    // FunctionsHttpError carries the JSON body with our message.
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const j = (await ctx.json()) as { error?: string };
        if (j?.error) throw new Error(j.error);
      } catch (e) {
        if (e instanceof Error && e.message) throw e;
      }
    }
    throw new Error(error.message || 'Upload service failed');
  }
  if (data?.error) throw new Error(data.error);
  return data as T;
}

/**
 * Upload a product image to R2 (bucket primeclothing).
 * Public URL: https://primeclothing.adastra.lk/products/<slug>/<file>.webp
 */
export async function uploadProductImage(productSlug: string, rawFile: File): Promise<{ url: string; key: string }> {
  const file = await prepareImageForUpload(rawFile);
  if (file.size <= 0 || file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Processed image is too large. Try a smaller source image.');
  }
  const data = await invoke<PresignResponse>({
    action: 'upload',
    folder: 'products',
    slug: productSlug || 'unknown',
    filename: file.name,
    contentType: file.type,
    contentLength: file.size,
  });
  if (!data?.uploadUrl || !data.publicUrl || !data.key) throw new Error('Invalid upload response from server');

  let res: Response;
  try {
    res = await fetch(data.uploadUrl, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
  } catch {
    throw new Error(
      'Upload blocked (CORS). In Cloudflare > R2 > primeclothing > Settings > CORS, allow PUT from this site (see supabase/r2-cors.json).'
    );
  }
  if (!res.ok) throw new Error(`Upload to storage failed (${res.status})`);
  return { url: data.publicUrl, key: data.key };
}

/** Delete an uploaded object from R2. Failures are not fatal for the caller. */
export async function deleteR2Object(key: string): Promise<void> {
  await invoke<{ deleted?: string }>({ action: 'delete', key });
}
