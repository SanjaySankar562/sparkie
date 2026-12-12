import { useEffect, useState } from 'react';
import { fetchHealth, type Health } from '@/services/api/client';
import { useOnline } from './useOnline';

/** Which server-side integrations are configured. null while checking. */
export function useHealth(): Health | null {
  const online = useOnline();
  const [health, setHealth] = useState<Health | null>(null);
  useEffect(() => {
    let alive = true;
    fetchHealth().then((h) => alive && setHealth(h));
    return () => {
      alive = false;
    };
  }, [online]);
  return health;
}
