import { addCalendarDays } from '../../lib/marketplaceQuotes.js';
import { sendEnquiry, sendMessage } from './index.js';

const preparation = new Map();

export async function requestQuote(input) {
  return sendEnquiry(input);
}

export async function listQuotes() {
  return [];
}

export async function respondToQuote(input) {
  return sendMessage(input);
}

export function matchesReadyBy(product, date, today) {
  const days = preparation.get(product.businessId) ?? (product.availableToday ? 0 : undefined);
  return days !== undefined && addCalendarDays(today, days) <= date
    && (date > today || product.availableToday);
}

export async function getLeadDays(businessId) {
  return preparation.get(businessId) ?? null;
}

export async function saveLeadDays(businessId, leadDays) {
  if (leadDays === null) preparation.delete(businessId);
  else preparation.set(businessId, leadDays);
}
