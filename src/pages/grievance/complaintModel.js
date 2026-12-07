export const REASONS = {
  misleading: 'Misleading listing or information',
  rights: 'Photos, branding or content rights',
  abuse: 'Harassment or inappropriate content',
  unsafe: 'Unsafe or prohibited content',
  other: 'Something else',
};

export const STATUSES = {
  new: 'New',
  in_review: 'In review',
  resolved: 'Resolved',
  rejected: 'Rejected',
};

export function complaintDate(value) {
  return new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
    .format(new Date(value));
}
