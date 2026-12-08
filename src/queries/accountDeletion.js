import { useQuery, useQueryClient } from '@tanstack/react-query';
import { clearLocal } from '../lib/recentLocal.js';
import { loadAccountDeletionService } from '../services/index.js';
import { useAuthStore } from '../stores/auth.js';
import { useLoginGateStore } from '../stores/loginGate.js';
import { qk } from './keys.js';

export function useAccountDeletionAvailability() {
  const userId = useAuthStore((state) => state.session?.userId);
  return useQuery({
    queryKey: qk.accountDeletion(userId),
    queryFn: async () => (await loadAccountDeletionService()).isAccountDeletionAvailable(),
    enabled: Boolean(userId),
    retry: false,
    meta: { silent: true },
  });
}

export function useDeleteAccount() {
  const queryClient = useQueryClient();
  // Keep the password out of the TanStack Query cache.
  return async (input) => {
    const { sessionVersion } = useAuthStore.getState();
    const service = await loadAccountDeletionService();
    await service.deleteMyAccount(input);
    if (useAuthStore.getState().sessionVersion !== sessionVersion) return;

    await queryClient.cancelQueries();
    queryClient.clear();
    clearLocal();
    useLoginGateStore.getState().cancel();
    if (navigator.serviceWorker) {
      // The backend has already removed this account's push subscription.
      void navigator.serviceWorker.getRegistration()
        .then((registration) => registration?.pushManager.getSubscription())
        .then((subscription) => subscription?.unsubscribe())
        .catch(() => {});
    }
    return service.clearDeletedAccountSession();
  };
}
