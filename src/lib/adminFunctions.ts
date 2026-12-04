import { getSupabase } from './supabase';

/** Call an admin-only Prime Clothing edge function with the current session token. */
export async function invokeAdminFunction<T>(name: string, body: Record<string, unknown>): Promise<T> {
  const { data: session } = await getSupabase().auth.getSession();
  const token = session.session?.access_token;
  if (!token) throw new Error('Sign in as a Prime Clothing admin first.');
  const { data, error } = await getSupabase().functions.invoke<T & { error?: string }>(name, {
    body: { ...body, access_token: token },
  });
  if (error) {
    const ctx = (error as { context?: Response }).context;
    if (ctx && typeof ctx.json === 'function') {
      try {
        const j = (await ctx.json()) as { error?: string };
        if (j?.error) throw new Error(j.error);
      } catch (e) {
        if (e instanceof Error && e.message) throw e;
      }
    }
    throw new Error(error.message || 'Request failed');
  }
  if (data?.error) throw new Error(data.error);
  return data as T;
}
