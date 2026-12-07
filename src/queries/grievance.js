import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { loadGrievanceService } from '../services';
import { useAuthStore } from '../stores/auth';
import { qk } from './keys';

export function useGrievanceConfig() {
  return useQuery({
    queryKey: qk.grievanceConfig,
    queryFn: async () => (await loadGrievanceService()).getGrievanceConfig(),
    staleTime: 60_000,
  });
}

export function useSubmitComplaint() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input) => (await loadGrievanceService()).submitComplaint(input),
    onSuccess: () => client.invalidateQueries({ queryKey: qk.complaints }),
    meta: { silent: true },
  });
}

export function useComplaints({ admin = false, status = '', targetType = '', enabled = true } = {}) {
  const userId = useAuthStore((state) => state.session?.userId);
  return useInfiniteQuery({
    queryKey: qk.complaintList(admin, userId, status, targetType),
    enabled: enabled && Boolean(userId),
    initialPageParam: 0,
    queryFn: async ({ pageParam }) => {
      const service = await loadGrievanceService();
      return admin
        ? service.listAdminComplaints({ status, targetType, offset: pageParam })
        : service.listMyComplaints(pageParam);
    },
    getNextPageParam: (page, _pages, offset) => page.length === 20 ? offset + 20 : undefined,
  });
}

export function useComplaintHistory(id, offset) {
  const userId = useAuthStore((state) => state.session?.userId);
  return useQuery({
    queryKey: qk.complaintHistory(userId, id, offset),
    enabled: Boolean(userId && id),
    queryFn: async () => (await loadGrievanceService()).listComplaintHistory(id, offset),
  });
}

export function useReviewComplaint() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input) => (await loadGrievanceService()).reviewComplaint(input),
    onSuccess: () => client.invalidateQueries({ queryKey: qk.complaints }),
    meta: { silent: true },
  });
}
