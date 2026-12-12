import { useEffect } from 'react';
import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import { cloudConfigured, getSupabase, pullState, pushState } from './cloud';
import { reconcile } from './merge';
import { INITIAL_DATA, mergeWithInitial, pickData, useStore, type UserData } from './store';

interface AuthState {
  status: 'disabled' | 'loading' | 'signed-out' | 'signed-in';
  email?: string;
  userId?: string;
  syncing: boolean;
  lastSyncedAt?: number;
  error?: string;
}

export const useAuth = create<AuthState>(() => ({ status: cloudConfigured ? 'loading' : 'disabled', syncing: false }));

const PUSH_DELAY_MS = 1500;

/** Sync for the signed-in user. Module-level so signing out can stop it before anything else runs. */
let active: { userId: string; timer?: ReturnType<typeof setTimeout>; unsubscribe: () => void; queue: Promise<void> } | null = null;
let applyingRemote = false;

// The stamp both copies had at this device's last sync, kept per user outside the synced data.
const SYNCED_PREFIX = 'pickforme:synced:';
const syncedKey = (userId: string) => `${SYNCED_PREFIX}${userId}`;
function lastSynced(userId: string): number | null {
  const v = Number(localStorage.getItem(syncedKey(userId)));
  return Number.isFinite(v) && v > 0 ? v : null;
}

// Which account this device's data belongs to: the last one that synced here.
const OWNER_KEY = 'pickforme:owner';

/**
 * Call after erasing this device or deleting the account. Forgets when each account last synced
 * here and which account owned the data, so the next sign-in treats the device as new: it takes
 * the account's cloud copy instead of uploading the empty device over it, and a new account
 * keeps the data that was on the device.
 */
export function forgetSyncStamps() {
  for (const k of Object.keys(localStorage)) if (k.startsWith(SYNCED_PREFIX)) localStorage.removeItem(k);
  localStorage.removeItem(OWNER_KEY);
}

/**
 * Pull the cloud copy, keep the right data (see `reconcile`), and push the result.
 * shortcut: a write from another device between our pull and push (well under a second) is
 * overwritten; a conditional update on updated_at would close that gap if it ever matters.
 */
async function sync(userId: string) {
  useAuth.setState({ syncing: true, error: undefined });
  try {
    const raw = await pullState(userId);
    if (active?.userId !== userId) return useAuth.setState({ syncing: false }); // signed out meanwhile
    const remote = raw ? mergeWithInitial(raw) : null;
    const local = pickData(useStore.getState());
    const owner = localStorage.getItem(OWNER_KEY);
    // The data on this device belongs to another account (someone else signed in here before).
    // Don't mix it into this account: use this account's cloud copy, or start empty.
    const next: UserData =
      owner && owner !== userId ? (remote ?? { ...INITIAL_DATA, updatedAt: Date.now() }) : reconcile(local, remote, lastSynced(userId));
    if (next !== local) {
      applyingRemote = true;
      useStore.getState().replaceData(next);
      applyingRemote = false;
    }
    if (!remote || next.updatedAt !== remote.updatedAt) await pushState(userId, next);
    localStorage.setItem(syncedKey(userId), String(next.updatedAt));
    localStorage.setItem(OWNER_KEY, userId); // the device's data now belongs to this account
    useAuth.setState({ syncing: false, lastSyncedAt: Date.now() });
  } catch (e) {
    applyingRemote = false;
    useAuth.setState({ syncing: false, error: e instanceof Error ? e.message : 'Sync failed' });
  }
}

// The app starts sync through useCloudSync; Settings restarts it when a delete fails.
export function start(userId: string) {
  stopCloudSync();
  const unsubscribe = useStore.subscribe((s, prev) => {
    if (applyingRemote || s.updatedAt === prev.updatedAt || !active) return;
    const a = active;
    clearTimeout(a.timer);
    a.timer = setTimeout(() => {
      a.queue = a.queue.then(() => sync(a.userId));
    }, PUSH_DELAY_MS);
  });
  active = { userId, unsubscribe, queue: Promise.resolve() };
  active.queue = active.queue.then(() => sync(userId));
}

/**
 * Stop syncing right away. Call before signing out so nothing more is uploaded. The promise
 * settles once a sync already running has finished: await it before deleting the cloud copy,
 * or that sync's upload could land after the delete and bring the copy back.
 */
export function stopCloudSync(): Promise<void> {
  if (!active) return Promise.resolve();
  const running = active.queue;
  clearTimeout(active.timer);
  active.unsubscribe();
  active = null;
  return running;
}

/** Keeps the signed-in user's data in Supabase. Does nothing when cloud sync isn't configured. */
export function useCloudSync() {
  useEffect(() => {
    if (!cloudConfigured) return;
    let unsubAuth: (() => void) | undefined;
    let cancelled = false;

    const handle = (session: Session | null) => {
      if (cancelled) return;
      if (!session) {
        stopCloudSync();
        useAuth.setState({ status: 'signed-out', email: undefined, userId: undefined });
        return;
      }
      if (active?.userId === session.user.id) return;
      useAuth.setState({ status: 'signed-in', email: session.user.email, userId: session.user.id });
      start(session.user.id);
    };

    getSupabase()
      .then(async (sb) => {
        const { data } = sb.auth.onAuthStateChange((_event, session) => handle(session));
        unsubAuth = () => data.subscription.unsubscribe();
        const { data: s } = await sb.auth.getSession();
        handle(s.session);
      })
      .catch((e: unknown) => useAuth.setState({ status: 'signed-out', error: e instanceof Error ? e.message : 'Could not load sign-in' }));

    return () => {
      cancelled = true;
      unsubAuth?.();
      stopCloudSync();
    };
  }, []);
}
