import { AppError } from '../errors.js';
import { getSupabase } from './client.js';
import { mapSupabaseError } from './errors.js';

const quoteErrors = {
  invalid_quote_request: 'Choose a valid date, quantity and fulfilment method.',
  quote_item_unavailable: 'This item or fulfilment method is no longer available.',
  quote_not_available_to_accept: 'This quote is no longer available to accept.',
  quote_already_sent: 'A quote has already been sent for this request.',
  invalid_seller_quote: 'Enter a valid total and a future date and time.',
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

export function listQuotes(threadId) {
  return result(getSupabase().from('enquiry_quote_requests')
    .select('id,product_name,needed_by,quantity,fulfilment,quote_total_paise,quote_ready_on,quote_ready_at,accepted_at')
    .eq('enquiry_id', threadId).order('created_at', { ascending: false }).order('id'));
}

export function respondToQuote({ id, offer }) {
  const args = { p_request: id };
  if (offer) {
    args.p_total_paise = offer.total;
    args.p_ready_on = offer.readyOn;
    args.p_ready_at = offer.readyAt;
  }
  return result(getSupabase().rpc('respond_to_enquiry_quote', args));
}

export async function getLeadDays(businessId) {
  const row = await result(getSupabase().from('business_preparation')
    .select('lead_days').eq('business_id', businessId).maybeSingle());
  return row?.lead_days ?? null;
}

export function saveLeadDays(businessId, leadDays) {
  const table = getSupabase().from('business_preparation');
  return result(leadDays === null
    ? table.delete().eq('business_id', businessId)
    : table.upsert({ business_id: businessId, lead_days: leadDays }));
}
