import { AppError } from '../errors';
import { getSupabase } from './client';
import { mapSupabaseError } from './errors';

const PAGE_SIZE = 20;

function mapComplaint(row) {
  return {
    id: row.id, targetType: row.target_type, reason: row.reason,
    status: row.status, reply: row.reply, createdAt: row.created_at, resolvedAt: row.resolved_at,
  };
}

export async function getGrievanceConfig() {
  const { data, error } = await getSupabase().rpc('grievance_config').maybeSingle();
  if (error?.code === 'PGRST202' || error?.code === '42883') return null;
  if (error) throw mapSupabaseError(error);
  return data ? { version: data.consent_version, text: data.consent_text, draft: data.consent_draft } : null;
}

export async function submitComplaint(input) {
  const client = getSupabase();
  const { data: { session }, error: authError } = await client.auth.getSession();
  if (authError) throw mapSupabaseError(authError);
  const { data, error } = await client.functions.invoke('submit-complaint', {
    body: input,
    headers: { Authorization: session ? `Bearer ${session.access_token}` : '' },
  });
  if (!error && data?.id) return data.id;
  const response = error?.context;
  if (response?.status === 429) throw new AppError('rate_limited', 'Too many reports. Please try again in an hour.');
  if (response?.status === 400) throw new AppError('validation', 'Check your report and try again.');
  if (response?.status === 401) throw new AppError('auth_required', 'Sign in again to submit this report.');
  if (response?.status === 404) throw new AppError('not_found', 'This item can no longer be reported.');
  throw new AppError('network', 'We could not submit the report. Please try again.');
}

export async function listMyComplaints(offset) {
  const { data, error } = await getSupabase().rpc('my_complaints', { p_offset: offset });
  if (error) throw mapSupabaseError(error);
  return (data ?? []).map(mapComplaint);
}

export async function listAdminComplaints({ status, targetType, offset }) {
  let query = getSupabase().from('complaints')
    .select('id, target_type, target_id, reporter_id, guest_email, reason, details, status, admin_note, reply, created_at, resolved_at')
    .order('created_at').order('id').range(offset, offset + PAGE_SIZE - 1);
  if (status) query = query.eq('status', status);
  if (targetType) query = query.eq('target_type', targetType);
  const { data, error } = await query;
  if (error) throw mapSupabaseError(error);
  return (data ?? []).map((row) => ({
    ...mapComplaint(row), targetId: row.target_id, reporterId: row.reporter_id,
    guestEmail: row.guest_email, details: row.details, adminNote: row.admin_note,
  }));
}

export async function listComplaintHistory(id, offset = 0) {
  const { data, error } = await getSupabase().from('complaint_history')
    .select('id, actor_id, status, admin_note, reply, created_at')
    .eq('complaint_id', id).order('id', { ascending: false }).range(offset, offset + PAGE_SIZE - 1);
  if (error) throw mapSupabaseError(error);
  return (data ?? []).map((row) => ({
    id: String(row.id), actorId: row.actor_id, status: row.status, adminNote: row.admin_note,
    reply: row.reply, createdAt: row.created_at,
  }));
}

export async function reviewComplaint({ id, status, adminNote, reply, revision }) {
  const { error } = await getSupabase().rpc('review_complaint', {
    p_id: id, p_status: status, p_admin_note: adminNote, p_reply: reply, p_expected_revision: revision,
  });
  if (error?.code === '40001') throw new AppError('validation', 'Someone updated this complaint. Refresh it and try again.');
  if (error) throw mapSupabaseError(error);
}
