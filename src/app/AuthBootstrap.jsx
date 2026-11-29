import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { dataSource, getSession, onAuthChange } from '../services/index.js';
import { useAuthStore } from '../stores/auth.js';
import { useLocationStore } from '../stores/location.js';
import { useMe } from '../queries/me.js';
import { resolveProfileLocationDefault } from '../lib/profileLocation.js';
import { startAuthSync } from './authSync.js';

/** Mount once inside the QueryClientProvider. Renders nothing. */
export default function AuthBootstrap() {
  const queryClient = useQueryClient();
  const authStatus = useAuthStore((s) => s.status);
  const userId = useAuthStore((s) => s.session?.userId);
  const sessionVersion = useAuthStore((s) => s.sessionVersion);
  const { data: profile } = useMe();
  const { id: profileId, homeLat, homeLng, homeLocality } = profile ?? {};

  useEffect(() => startAuthSync({
    dataSource,
    getSession,
    onAuthChange,
    queryClient,
    initialUserId: useAuthStore.getState().session?.userId ?? null,
    setSession: useAuthStore.getState().setSession,
  }), [queryClient]);

  // Apply the signed-in profile's default on login and when its saved home area changes.
  useEffect(() => {
    if (authStatus !== 'authenticated' || !userId || profileId !== userId) return;
    const currentAuth = useAuthStore.getState();
    if (currentAuth.session?.userId !== userId || currentAuth.sessionVersion !== sessionVersion) return;

    const locationStore = useLocationStore.getState();
    const defaultLocation = resolveProfileLocationDefault(locationStore, { homeLat, homeLng, homeLocality });
    if (defaultLocation === 'clear') {
      locationStore.clear();
    } else if (defaultLocation) {
      locationStore.setFromProfile({ ...defaultLocation, ownerId: userId });
    }
  }, [authStatus, userId, sessionVersion, profileId, homeLat, homeLng, homeLocality]);

  return null;
}
