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

const indiaClock = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function matchesReadyBy(product, date, today) {
  const schedule = preparation.get(product.businessId) ?? (
    product.availableToday ? { leadDays: 0, daysOff: 0, cutoff: null, closedDates: [] } : null
  );
  if (!schedule || date < today || (date === today && !product.availableToday)) return false;
  const isOpen = (day) => !(schedule.daysOff & (1 << ((new Date(day).getUTCDay() + 6) % 7)))
    && !schedule.closedDates.includes(day);
  if (!isOpen(date)) return false;

  const nextDay = schedule.cutoff && indiaClock.format(new Date()) >= schedule.cutoff ? 1 : 0;
  let openDays = 0;
  for (let day = addCalendarDays(today, nextDay); day <= date; day = addCalendarDays(day, 1)) {
    if (isOpen(day)) openDays++;
  }
  return openDays > schedule.leadDays;
}

export async function getPreparation(businessId) {
  return preparation.get(businessId) ?? null;
}

export async function savePreparation(businessId, schedule) {
  if (schedule === null) preparation.delete(businessId);
  else preparation.set(businessId, schedule);
}
