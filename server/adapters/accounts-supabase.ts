// Deletes a Sparkie account in Supabase. Needs SUPABASE_SECRET_KEY, an admin key that stays on this server.
// Deleting the user also deletes its user_state row (on delete cascade in supabase/migrations).
import { createClient } from '@supabase/supabase-js';
import { PublicError } from '../errors.ts';

export interface AccountsAdapter {
  /** Deletes the account the access token belongs to, with its synced data. */
  deleteAccount(accessToken: string): Promise<void>;
}

export function createSupabaseAccounts(url: string, secretKey: string): AccountsAdapter {
  const admin = createClient(url, secretKey, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  return {
    async deleteAccount(accessToken) {
      // Asks Supabase Auth whose token this is, so a forged or expired token can't name another account.
      const { data, error } = await admin.auth.getUser(accessToken);
      if (error?.status === 401 || error?.status === 403 || (!error && !data.user)) {
        throw new PublicError(401, 'unauthorized', 'Your sign-in has expired. Sign in again, then try once more.');
      }
      if (error) throw new PublicError(502, 'accounts_unavailable', 'Couldn’t reach the account service. Try again later.');
      const { error: deleteError } = await admin.auth.admin.deleteUser(data.user!.id);
      if (deleteError) {
        console.error('Account deletion failed:', deleteError.message);
        throw new PublicError(502, 'account_delete_failed', 'Couldn’t delete your account. Try again later.');
      }
    },
  };
}
