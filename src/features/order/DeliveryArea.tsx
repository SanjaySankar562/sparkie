import { useState } from 'react';
import { LocateFixed, MapPin, X } from 'lucide-react';
import { toast } from 'sonner';
import { create } from 'zustand';
import { useStore } from '@/services/storage/store';
import { Button } from '@/components/ui/button';
import { Input, SwitchRow } from '@/components/ui/primitives';

interface LocationState {
  /** Typed area. Persisted only when the user turns on "remember" (see store.setSettings). */
  area: string;
  /** Device position for this session only — never persisted. */
  coords: { lat: number; lng: number } | null;
  setArea: (area: string) => void;
  setCoords: (coords: LocationState['coords']) => void;
}

export const useDeliveryLocation = create<LocationState>((set) => ({
  area: useStore.getState().settings.deliveryArea,
  coords: null,
  setArea: (area) => {
    set({ area });
    if (useStore.getState().settings.rememberArea) useStore.getState().setSettings({ deliveryArea: area });
  },
  setCoords: (coords) => set({ coords }),
}));

export function DeliveryArea() {
  const { area, coords, setArea, setCoords } = useDeliveryLocation();
  const remember = useStore((s) => s.settings.rememberArea);
  const setSettings = useStore((s) => s.setSettings);
  const [locating, setLocating] = useState(false);

  const locate = () => {
    if (!('geolocation' in navigator)) {
      toast.error('Location isn’t available in this browser. Type your area instead.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        toast.success('Using your location for this session');
      },
      (err) => {
        setLocating(false);
        toast.error(err.code === err.PERMISSION_DENIED ? 'Location permission was denied. Type your area instead.' : 'Couldn’t get your location. Type your area instead.');
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 10 * 60_000 },
    );
  };

  return (
    <div className="space-y-3">
      <label htmlFor="delivery-area" className="flex items-center gap-1.5 text-sm font-semibold">
        <MapPin className="size-4" /> Deliver to
      </label>
      <div className="flex gap-2">
        <Input id="delivery-area" value={area} onChange={(e) => setArea(e.target.value)} placeholder="Area and city, e.g. Indiranagar, Bengaluru" autoComplete="address-level2" maxLength={120} />
        <Button variant="outline" onClick={locate} disabled={locating} aria-label="Use my current location" className="shrink-0">
          <LocateFixed /> <span className="hidden sm:inline">{locating ? 'Locating…' : 'Use my location'}</span>
        </Button>
      </div>
      {coords && (
        <p className="flex items-center gap-2 text-xs text-muted">
          Using your device location for restaurant search — kept only until you close the app.
          <button type="button" onClick={() => setCoords(null)} className="inline-flex items-center gap-0.5 font-medium text-fg underline-offset-2 hover:underline">
            <X className="size-3" /> Stop
          </button>
        </p>
      )}
      <SwitchRow
        id="remember-area"
        label="Remember my area on this device"
        hint="Only the text you typed is saved, never your exact location."
        checked={remember}
        onCheckedChange={(v) => setSettings({ rememberArea: v, deliveryArea: v ? area : '' })}
      />
    </div>
  );
}
