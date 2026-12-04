/**
 * Cloudflare R2 public custom domain for Prime Clothing.
 *
 * Bucket `primeclothing` is served at https://primeclothing.adastra.lk.
 * Uploads go through the Supabase Edge Function `pc-r2-upload`, which checks
 * pc_is_admin() and returns a short-lived presigned PUT URL.
 *
 * Object layout:
 * - products/<product-slug>/<timestamp>-<file>.webp
 */
export const R2_PRIME_CLOTHING_BASE = 'https://primeclothing.adastra.lk';
export const R2_UPLOAD_FUNCTION = 'pc-r2-upload';

export function r2Url(objectKey: string): string {
  return `${R2_PRIME_CLOTHING_BASE}/${objectKey.replace(/^\//, '')}`;
}

/** Object key for a URL on the Prime Clothing R2 domain, or null for other URLs. */
export function r2KeyFromUrl(url: string): string | null {
  const prefix = `${R2_PRIME_CLOTHING_BASE}/`;
  return url.startsWith(prefix) ? url.slice(prefix.length) : null;
}
