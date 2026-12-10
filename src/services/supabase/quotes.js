import { todayInIndia } from '../../lib/marketplaceQuotes.js';
import { AppError } from '../errors.js';
import { getSupabase } from './client.js';
import { mapSupabaseError } from './errors.js';

const quoteErrors = {
  invalid_quote_request: 'Choose a valid date, quantity and fulfilment method.',
  quote_item_unavailable: 'This item or fulfilment method is no longer available.',
  quote_no_longer_open: 'This quote has expired or been declined.',
  quote_version_changed: 'The quote changed. Review the latest offer before continuing.',
  quote_already_accepted: 'The buyer already accepted this quote.',
  invalid_seller_quote: 'Set an expiry in the future and at or before the ready time.',
};

async function result(query) {
  const { data, error } = await query;
  if (error) {
    const message = Object.hasOwn(quoteErrors, error.message) && quoteErrors[error.message];
    throw message ? new AppError('validation', message, error) : mapSupabaseError(error);
  }
  return data;
}

export function requestQuote({ businessId, productId, quote }) {
  return result(getSupabase().rpc('request_enquiry_quote', {
    p_request: quote.id,
    p_business: businessId,
    p_product: productId,
    p_needed_by: quote.neededBy,
    p_quantity: quote.quantity,
    p_fulfilment: quote.fulfilment,
    p_notes: quote.notes,
  }));
}

export async function listQuotes(threadId) {
  const rows = await result(getSupabase().from('enquiry_quote_requests')
    .select('id,product_name,needed_by,quantity,fulfilment,accepted_at,enquiry_quote_versions(version,total_paise,ready_on,ready_at,expires_at,declined_at)')
    .eq('enquiry_id', threadId).order('created_at', { ascending: false }).order('id'));
  return rows.map((row) => ({
    id: row.id,
    productName: row.product_name,
    neededBy: row.needed_by,
    quantity: row.quantity,
    fulfilment: row.fulfilment,
    acceptedAt: row.accepted_at,
    versions: row.enquiry_quote_versions.sort((a, b) => b.version - a.version).map((version) => ({
      version: version.version,
      totalPaise: version.total_paise,
      readyOn: version.ready_on,
      readyAt: version.ready_at,
      expiresAt: version.expires_at,
      declinedAt: version.declined_at,
    })),
  }));
}

export function respondToQuote({ id, action, expectedVersion, offer }) {
  const args = { p_request: id, p_action: action, p_expected_version: expectedVersion };
  if (offer) {
    args.p_total_paise = offer.total;
    args.p_ready_on = offer.readyOn;
    args.p_ready_at = offer.readyAt;
    args.p_expires_at = offer.expiresAt;
  }
  return result(getSupabase().rpc('act_on_enquiry_quote', args));
}

export async function getPreparation(businessId) {
  const row = await result(getSupabase().from('business_preparation')
    .select('lead_days,days_off,cutoff_ist,closed_dates').eq('business_id', businessId).maybeSingle());
  if (!row) return null;
  const today = todayInIndia();
  return {
    leadDays: row.lead_days,
    daysOff: row.days_off,
    cutoff: row.cutoff_ist?.slice(0, 5) ?? null,
    closedDates: [...new Set(row.closed_dates)].filter((date) => date >= today).sort(),
  };
}

export function savePreparation(businessId, schedule) {
  const table = getSupabase().from('business_preparation');
  return result(schedule === null
    ? table.delete().eq('business_id', businessId)
    : table.upsert({ business_id: businessId, lead_days: schedule.leadDays,
      days_off: schedule.daysOff, cutoff_ist: schedule.cutoff, closed_dates: schedule.closedDates }));
}
