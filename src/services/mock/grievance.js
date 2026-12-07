import { clientContent } from '../../lib/clientContent';
import { AppError } from '../errors';
import { getMe, getSession } from './index';

const complaints = [];
const history = [];
const requests = new Map();

export async function getGrievanceConfig() {
  return clientContent.contentConsent;
}

export async function submitComplaint({ requestId, targetType, targetId, reason, details, email }) {
  const session = await getSession().catch((error) => {
    if (error.code !== 'unavailable_in_mock') throw error;
    return null;
  });
  const reporterId = session?.userId ?? null;
  const guestEmail = reporterId ? null : email.trim().toLowerCase();
  if (targetType === 'thread' && !reporterId) throw new AppError('auth_required');
  const actor = reporterId ?? guestEmail;
  const key = actor + ':' + requestId;
  if (requests.has(key)) return requests.get(key);
  const recent = complaints.filter((item) => (item.reporterId ?? item.guestEmail) === actor
    && Date.now() - Date.parse(item.createdAt) < 3_600_000);
  if (recent.length >= 5) throw new AppError('rate_limited', 'Too many reports. Please try again in an hour.');
  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  complaints.push({
    id, targetType, targetId, reason, details, reporterId, guestEmail,
    status: 'new', adminNote: null, reply: null, createdAt, resolvedAt: null,
  });
  history.push({ id: String(history.length + 1), complaintId: id, actorId: null, status: 'new', createdAt });
  requests.set(key, id);
  return id;
}

async function requireAdmin() {
  if ((await getMe())?.role !== 'admin') throw new AppError('forbidden');
}

export async function listMyComplaints(offset) {
  const session = await getSession();
  if (!session) throw new AppError('auth_required');
  return complaints.filter((item) => item.reporterId === session.userId).reverse()
    .slice(offset, offset + 20).map(({ id, targetType, reason, status, reply, createdAt, resolvedAt }) => ({
      id, targetType, reason, status, reply, createdAt, resolvedAt,
    }));
}

export async function listAdminComplaints({ status, targetType, offset }) {
  await requireAdmin();
  return complaints.filter((c) => (!status || c.status === status) && (!targetType || c.targetType === targetType))
    .slice(offset, offset + 20);
}

export async function listComplaintHistory(id, offset = 0) {
  await requireAdmin();
  return history.filter((item) => item.complaintId === id).reverse().slice(offset, offset + 20);
}

export async function reviewComplaint({ id, status, adminNote, reply, revision }) {
  await requireAdmin();
  const item = complaints.find((c) => c.id === id);
  if (!item) throw new AppError('not_found');
  if (history.findLast((event) => event.complaintId === id)?.id !== revision) {
    throw new AppError('validation', 'Someone updated this complaint. Refresh it and try again.');
  }
  const createdAt = new Date().toISOString();
  const resolvedAt = ['resolved', 'rejected'].includes(status)
    ? (item.status === status ? item.resolvedAt : createdAt) : null;
  Object.assign(item, { status, adminNote, reply, resolvedAt });
  history.push({
    id: String(history.length + 1), complaintId: id, actorId: (await getSession()).userId,
    status, adminNote, reply, createdAt,
  });
}
