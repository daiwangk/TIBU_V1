const indiaDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit',
});
const dateLabel = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'UTC', month: 'short', day: 'numeric', year: 'numeric',
});
const quotePrice = new Intl.NumberFormat('en-IN', {
  style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2,
});
const indiaDateTime = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short',
});
const timeLabel = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit',
});

export function todayInIndia() {
  const parts = Object.fromEntries(indiaDate.formatToParts(new Date()).map(({ type, value }) => [type, value]));
  return `${parts.year}-${parts.month}-${parts.day}`;
}

export function addCalendarDays(date, days) {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function validReadyBy(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return '';
  const today = todayInIndia();
  const parsed = new Date(`${value}T00:00:00Z`);
  if (!Number.isFinite(+parsed) || parsed.toISOString().slice(0, 10) !== value) return '';
  return value >= today && value <= addCalendarDays(today, 365) ? value : '';
}

export const displayQuoteDate = (date) => dateLabel.format(new Date(`${date}T00:00:00Z`));
export const quoteReadyInstant = (date, time) => new Date(`${date}T${time}+05:30`);
export const displayQuoteTime = (date, time) => timeLabel.format(quoteReadyInstant(date, time));

export const displayIndiaInstant = (instant) => indiaDateTime.format(new Date(instant));

export const formatQuotePrice = (paise) => quotePrice.format(paise / 100);

export function priceToPaise(value) {
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.split('.');
  const amount = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return amount > 0 && amount <= 2147483647 ? amount : null;
}
