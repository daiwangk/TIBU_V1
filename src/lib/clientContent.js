/**
 * @typedef {{ heading: string, paragraphs?: string[], list?: string[] }} ContentSection
 * @typedef {{
 *   supportEmail: string|null,
 *   policies: Record<'privacy'|'terms', ContentSection[]|null>,
 *   additions: Record<'help'|'privacy'|'terms', ContentSection[]|null>,
 * }} ClientContent
 */

/** @type {ClientContent} */
export const clientContent = {
  supportEmail: null, // TODO: client-approved public support address.
  policies: {
    privacy: null, // TODO: client-approved privacy policy.
    terms: null, // TODO: client-approved terms.
  },
  additions: {
    // TODO: add the client's sections, or use [] to confirm a page needs no additions.
    help: null,
    privacy: null,
    terms: null,
  },
};

/** @param {string|null} value */
export function configuredSupportEmail(value) {
  const email = typeof value === 'string' ? value.trim() : '';
  if (!/^[^\s@<>]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(email)) return null;

  const domain = email.split('@')[1];
  if (/(?:^|\.)example\.(?:com|net|org)$|\.(?:example|invalid|localhost|test)$/i.test(domain)) return null;

  return email;
}

/** @param {ContentSection[]|null} value */
export function policySections(value) {
  return Array.isArray(value) ? value : [];
}

export function missingClientContent() {
  const missing = [];
  if (!configuredSupportEmail(clientContent.supportEmail)) missing.push('support email');
  if (!policySections(clientContent.policies.privacy).length) missing.push('privacy policy');
  if (!policySections(clientContent.policies.terms).length) missing.push('terms and conditions');
  for (const [page, additions] of Object.entries(clientContent.additions)) {
    if (!Array.isArray(additions)) missing.push(page + ' additions');
  }
  return missing;
}
