import { createClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

/**
 * True when both env vars are set. When false the whole app runs on the
 * localStorage demo backend and the client below is never used.
 */
export const isSupabaseConfigured = Boolean(url && anonKey);

// createClient throws on an empty URL, so use inert placeholders in demo mode.
export const supabase = createClient(url || 'http://127.0.0.1:54321', anonKey || 'demo-anon-key', {
  auth: {
    persistSession: isSupabaseConfigured,
    autoRefreshToken: isSupabaseConfigured,
    detectSessionInUrl: isSupabaseConfigured,
  },
});

export const PRODUCT_IMAGES_BUCKET = 'product-images';
