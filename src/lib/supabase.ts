import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/** Dedicated Prime Clothing project (wlhqutqfpblnbacowfdf). Public URL and anon key only. */
const DEFAULT_SUPABASE_URL = 'https://wlhqutqfpblnbacowfdf.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndsaHF1dHFmcGJsbmJhY293ZmRmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0MDUwOTIsImV4cCI6MjExMTk4MTA5Mn0.AU3Shyf_In44KhJNDcgNAP5PXQJFLWpsutnE4duyuM8';

const url = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim() || DEFAULT_SUPABASE_URL;
const anonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim() || DEFAULT_SUPABASE_ANON_KEY;

/** Always true now: the public project URL and anon key are built in, and env vars can still override them. */
export const isSupabaseConfigured = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

/**
 * Dedicated Prime Clothing Supabase project. Env vars override the defaults when set.
 * The session is stored under its own key so it never collides with other apps on the same origin.
 */
export function getSupabase(): SupabaseClient {
  if (!isSupabaseConfigured) throw new Error('Supabase is not configured (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).');
  if (!client) {
    client = createClient(url, anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, storageKey: 'pc-auth' },
    });
  }
  return client;
}
