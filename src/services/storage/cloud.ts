// Optional accounts + sync with Supabase. Loaded only when VITE_SUPABASE_URL and
// VITE_SUPABASE_ANON_KEY are set (the anon key is public by design; Row Level Security
// in supabase/migrations restricts each user to their own row).
import type { SupabaseClient } from '@supabase/supabase-js';
import { api } from '@/services/api/client';
import type { UserData } from './store';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const cloudConfigured = Boolean(url && anonKey);

let client: Promise<SupabaseClient> | null = null;

export function getSupabase(): Promise<SupabaseClient> {
  if (!cloudConfigured) return Promise.reject(new Error('Cloud sync is not configured.'));
  client ??= import('@supabase/supabase-js').then(({ createClient }) =>
    createClient(url!, anonKey!, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } }),
  );
  return client;
}

export async function sendMagicLink(email: string): Promise<void> {
  const sb = await getSupabase();
  const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: `${window.location.origin}/you?tab=settings` } });
  if (error) throw error;
}

export async function signOut(): Promise<void> {
  const sb = await getSupabase();
  await sb.auth.signOut();
}

export async function pullState(userId: string): Promise<UserData | null> {
  const sb = await getSupabase();
  const { data, error } = await sb.from('user_state').select('data').eq('user_id', userId).maybeSingle();
  if (error) throw error;
  return (data?.data as UserData | undefined) ?? null;
}

export async function pushState(userId: string, data: UserData): Promise<void> {
  const sb = await getSupabase();
  const { error } = await sb.from('user_state').upsert({ user_id: userId, data, updated_at: new Date(data.updatedAt || Date.now()).toISOString() });
  if (error) throw error;
}

export async function deleteCloudData(userId: string): Promise<void> {
  const sb = await getSupabase();
  const { error } = await sb.from('user_state').delete().eq('user_id', userId);
  if (error) throw error;
}

/** Deletes the signed-in account and its synced data, through the Sparkie server (it holds the admin key). */
export async function deleteAccount(): Promise<void> {
  const sb = await getSupabase();
  const { data } = await sb.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('You’re not signed in. Sign in again, then try once more.');
  await api<{ deleted: true }>('/api/account', { method: 'DELETE', token });
}
