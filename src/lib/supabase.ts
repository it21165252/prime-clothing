import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = String(import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const anonKey = String(import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

/** True when the storefront should talk to Supabase instead of the localStorage demo backend. */
export const isSupabaseConfigured = Boolean(url && anonKey);

let client: SupabaseClient | null = null;

/**
 * Shared Supabase project (also used by Athena and StudyBuddy). Prime Clothing only
 * reads and writes pc_ tables. The session is stored under its own key so it never
 * collides with the other apps if they ever run on the same origin.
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
