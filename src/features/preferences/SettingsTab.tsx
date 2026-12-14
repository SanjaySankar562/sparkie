import { useState } from 'react';
import { Link } from 'react-router';
import { CloudOff, Download, LogOut, Mail, RefreshCw, Share, SquarePlus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { DELIVERY_PLATFORMS, type PlatformId } from '@/services/restaurants/platforms';
import { REGIONS, regionConfig } from '@/services/streaming/regions';
import { cloudConfigured, deleteAccount, deleteCloudData, sendMagicLink, signOut } from '@/services/storage/cloud';
import { forgetSyncStamps, start, stopCloudSync, useAuth } from '@/services/storage/useCloudSync';
import { pickData, useStore, type Theme } from '@/services/storage/store';
import { isIos, isStandalone, useInstallPrompt } from '@/hooks/useAppChrome';
import { useHealth } from '@/hooks/useHealth';
import { useOnline } from '@/hooks/useOnline';
import { ChipGroup, FieldLabel, Segmented } from '@/components/ui/choice';
import { Button } from '@/components/ui/button';
import { Card, Input, Notice, SectionTitle, SwitchRow } from '@/components/ui/primitives';
import { TmdbCredit } from '@/features/watch/TmdbCredit';

function InstallCard() {
  const { canInstall, install, installed } = useInstallPrompt();
  const standalone = isStandalone();
  return (
    <Card className="space-y-3 p-5">
      <SectionTitle>Install the app</SectionTitle>
      {standalone || installed ? (
        <p className="text-sm text-muted">Sparkie is installed. Recipes, saved lists and your watchlist work offline.</p>
      ) : canInstall ? (
        <>
          <p className="text-sm text-muted">Add Sparkie to your home screen or desktop. It opens like an app and works offline for recipes and saved lists.</p>
          <Button onClick={() => void install()}>
            <Download /> Install Sparkie
          </Button>
        </>
      ) : isIos() ? (
        <p className="text-sm text-muted">
          In Safari, tap <Share className="inline size-4" aria-label="Share" /> Share, then <SquarePlus className="inline size-4" aria-hidden /> “Add to Home Screen”.
        </p>
      ) : (
        <p className="text-sm text-muted">Use your browser’s menu and choose “Install app” or “Add to Home screen”.</p>
      )}
    </Card>
  );
}

function AccountCard() {
  const auth = useAuth();
  const online = useOnline();
  const [email, setEmail] = useState('');
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // Blocks a second tap: it would fail on the deleted account and turn sync back on.
  const [deleting, setDeleting] = useState(false);
  // With the server's admin key the whole account goes; without it, only the synced data.
  const fullDelete = useHealth()?.accounts === true;

  const removeFromCloud = async () => {
    const userId = auth.userId!;
    setDeleting(true);
    // Stop syncing and wait for an upload in flight first, or it could bring the copy back after the delete.
    await stopCloudSync();
    try {
      try {
        if (fullDelete) await deleteAccount();
        else await deleteCloudData(userId);
      } catch (err) {
        start(userId); // nothing was deleted, so keep syncing
        throw err;
      }
      await signOut();
      forgetSyncStamps();
      toast.success(fullDelete ? 'Your account and cloud copy were deleted. Data on this device is kept.' : 'Your cloud copy was deleted. Data on this device is kept.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Couldn’t delete it. Try again.');
    }
    setConfirmDelete(false);
    setDeleting(false);
  };

  if (!cloudConfigured) {
    return (
      <Card className="space-y-2 p-5">
        <SectionTitle>Account & sync</SectionTitle>
        <p className="flex items-start gap-2 text-sm text-muted">
          <CloudOff className="mt-0.5 size-4 shrink-0" aria-hidden /> You’re using Sparkie as a guest. Everything is saved on this device only. Accounts and sync aren’t set up on this server.
        </p>
      </Card>
    );
  }

  return (
    <Card className="space-y-3 p-5">
      <SectionTitle>Account & sync</SectionTitle>
      {auth.status === 'loading' && <p className="text-sm text-muted">Checking sign-in…</p>}
      {auth.status === 'signed-out' &&
        (sentTo ? (
          <Notice title="Check your email">We sent a sign-in link to {sentTo}. Open it on this device to sync your data.</Notice>
        ) : (
          <form
            className="space-y-2"
            onSubmit={async (e) => {
              e.preventDefault();
              setSending(true);
              try {
                await sendMagicLink(email.trim());
                setSentTo(email.trim());
              } catch (err) {
                toast.error(err instanceof Error ? err.message : 'Couldn’t send the link');
              } finally {
                setSending(false);
              }
            }}
          >
            <p className="text-sm text-muted">Optional: sign in to sync favourites, lists and preferences across your devices. Without an account, data stays on this device.{' '}
              <Link to="/privacy" className="underline">
                How sign-in data is used
              </Link>
            </p>
            <label htmlFor="signin-email" className="sr-only">
              Email address
            </label>
            <div className="flex gap-2">
              <Input id="signin-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
              <Button type="submit" disabled={sending || !online} className="shrink-0">
                <Mail /> {sending ? 'Sending…' : 'Email me a link'}
              </Button>
            </div>
          </form>
        ))}
      {auth.status === 'signed-in' && (
        <div className="space-y-3">
          <p className="text-sm">
            Signed in as <span className="font-semibold">{auth.email}</span>
          </p>
          <p className="flex items-center gap-1.5 text-xs text-muted">
            <RefreshCw className={auth.syncing ? 'size-3 animate-spin' : 'size-3'} aria-hidden />
            {auth.syncing ? 'Syncing…' : auth.lastSyncedAt ? `Synced ${new Date(auth.lastSyncedAt).toLocaleTimeString()}` : 'Changes sync automatically'}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              disabled={deleting}
              onClick={() => {
                stopCloudSync();
                void signOut();
              }}
            >
              <LogOut /> Sign out
            </Button>
            {confirmDelete ? (
              <Button variant="danger" onClick={removeFromCloud} disabled={deleting}>
                <Trash2 /> {deleting ? 'Deleting…' : fullDelete ? 'Confirm: delete account and cloud copy' : 'Confirm: delete cloud copy'}
              </Button>
            ) : (
              <Button variant="ghost" onClick={() => setConfirmDelete(true)}>
                {fullDelete ? 'Delete my account' : 'Delete my cloud data'}
              </Button>
            )}
          </div>
        </div>
      )}
      {auth.error && <p className="text-xs text-danger">{auth.error}</p>}
    </Card>
  );
}

function DataCard() {
  const resetAll = useStore((s) => s.resetAll);
  const signedIn = useAuth((s) => s.status === 'signed-in');
  const [confirm, setConfirm] = useState(false);
  const exportData = () => {
    const blob = new Blob([JSON.stringify(pickData(useStore.getState()), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pickforme-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <Card className="space-y-3 p-5">
      <SectionTitle>Your data</SectionTitle>
      <p className="text-sm text-muted">
        Favourites, lists, history and preferences are stored in this browser.{' '}
        <Link to="/privacy" className="underline">
          Privacy
        </Link>
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={exportData}>
          <Download /> Export as JSON
        </Button>
        {confirm ? (
          <>
            <Button
              variant="danger"
              onClick={async () => {
                // Reset this device only: stop syncing first so the empty state is never uploaded.
                if (signedIn) {
                  stopCloudSync();
                  await signOut();
                }
                resetAll();
                forgetSyncStamps(); // so the next sign-in downloads the cloud copy instead of erasing it
                setConfirm(false);
                toast.success(signedIn ? 'Signed out and reset this device. Your cloud copy is kept.' : 'Everything on this device was reset');
              }}
            >
              <Trash2 /> {signedIn ? 'Yes, sign out and erase this device' : 'Yes, erase everything'}
            </Button>
            <Button variant="ghost" onClick={() => setConfirm(false)}>
              Cancel
            </Button>
          </>
        ) : (
          <Button variant="ghost" onClick={() => setConfirm(true)}>
            Reset everything…
          </Button>
        )}
      </div>
    </Card>
  );
}

function CreditsCard() {
  return (
    <Card className="space-y-3 p-5">
      <SectionTitle>Credits</SectionTitle>
      <TmdbCredit />
      <p className="text-xs text-subtle">
        Dish photos come from Wikipedia and Wikimedia Commons, each under its own free licence. Tap “Photo: Wikipedia” on a recipe photo to see its author and licence.
        Recipes are written for Sparkie.
      </p>
    </Card>
  );
}

export function SettingsTab() {
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  return (
    <div className="space-y-6">
      <Card className="space-y-4 p-5">
        <SectionTitle>App settings</SectionTitle>
        <div>
          <FieldLabel>Theme</FieldLabel>
          <Segmented<Theme>
            label="Theme"
            options={[
              { value: 'system', label: 'Device' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
            value={settings.theme}
            onChange={(theme) => setSettings({ theme })}
          />
        </div>
        <div>
          <FieldLabel>Streaming country</FieldLabel>
          <Segmented label="Streaming country" options={REGIONS.map((r) => ({ value: r.code, label: r.name }))} value={regionConfig(settings.region).code} onChange={(region) => setSettings({ region })} />
        </div>
        <div>
          <FieldLabel>Delivery apps</FieldLabel>
          <ChipGroup<PlatformId> label="Delivery apps" options={DELIVERY_PLATFORMS.map((p) => ({ value: p.id, label: p.name }))} value={settings.orderPlatforms} onChange={(orderPlatforms) => setSettings({ orderPlatforms })} />
        </div>
        <SwitchRow id="set-sound" label="Sound effects" hint="Ticks while the wheel spins and a jingle when it lands" checked={settings.sound} onCheckedChange={(sound) => setSettings({ sound })} />
        <SwitchRow id="set-time" label="Suit picks to the time" hint="Breakfast dishes are more likely in the morning, films at the weekend. Nothing is ruled out." checked={settings.timeAware} onCheckedChange={(timeAware) => setSettings({ timeAware })} />
        <SwitchRow id="set-repeats" label="Allow repeat picks" hint="Off: the wheel avoids your last 5 picks in each tab" checked={settings.allowRepeats} onCheckedChange={(allowRepeats) => setSettings({ allowRepeats })} />
        <SwitchRow
          id="set-area"
          label="Remember my delivery area"
          hint={settings.rememberArea && settings.deliveryArea ? `Saved: “${settings.deliveryArea}”` : 'Only the text you type. Your device location is never saved.'}
          checked={settings.rememberArea}
          onCheckedChange={(rememberArea) => setSettings({ rememberArea })}
        />
      </Card>
      <AccountCard />
      <InstallCard />
      <DataCard />
      <CreditsCard />
    </div>
  );
}
