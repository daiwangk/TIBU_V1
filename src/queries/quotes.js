import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { loadQuoteService } from '../services/index.js';
import { qk } from './keys.js';

export const enquiryQuotesKey = (threadId) => ['enquiry-quotes', threadId];

export function useThreadQuotes(threadId) {
  return useQuery({
    queryKey: enquiryQuotesKey(threadId),
    queryFn: async () => (await loadQuoteService()).listQuotes(threadId),
    refetchInterval: 20000,
  });
}

export function useQuoteResponse(threadId) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input) => (await loadQuoteService()).respondToQuote(input),
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: enquiryQuotesKey(threadId) }),
      client.invalidateQueries({ queryKey: qk.thread(threadId) }),
      client.invalidateQueries({ queryKey: ['threads'] }),
      client.invalidateQueries({ queryKey: qk.unread }),
    ]),
  });
}

export function usePreparation(businessId) {
  const client = useQueryClient();
  const queryKey = ['business-preparation', businessId];
  const query = useQuery({
    queryKey,
    queryFn: async () => (await loadQuoteService()).getLeadDays(businessId),
  });
  const save = useMutation({
    mutationFn: async (days) => (await loadQuoteService()).saveLeadDays(businessId, days),
    onSuccess: (data, days) => {
      client.setQueryData(queryKey, days);
      return client.invalidateQueries({ queryKey: ['products'] });
    },
  });
  return { query, save };
}
