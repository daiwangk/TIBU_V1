import privacyContent from './privacyContent.js';
import termsContent from './termsContent.js';

/**
 * @typedef {{ heading: string, paragraphs?: string[], list?: string[] }} ContentSection
 * @typedef {{ draft: boolean, lastUpdated: string, sections: ContentSection[] }} PolicyContent
 * @typedef {{
 *   supportEmail: string|null,
 *   policies: Record<'privacy'|'terms', PolicyContent>,
 *   additions: Record<'help'|'privacy'|'terms', ContentSection[]|null>,
 * }} ClientContent
 */

/** @type {ClientContent} */
export const clientContent = {
  supportEmail: 'hey.tibu@gmail.com',
  policies: {
    privacy: privacyContent,
    terms: termsContent,
  },
  additions: {
    // Paste Laiba's extra sections here, or use [] when she confirms a page needs none.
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

/** @param {PolicyContent} policy */
export function isPublishedPolicy(policy) {
  return policy.draft === false && Boolean(policy.lastUpdated.trim()) && policy.sections.length > 0;
}

export function missingClientContent() {
  const missing = [];
  if (!configuredSupportEmail(clientContent.supportEmail)) missing.push('support email');
  if (!isPublishedPolicy(clientContent.policies.privacy)) missing.push('Privacy copy');
  if (!isPublishedPolicy(clientContent.policies.terms)) missing.push('Terms copy');
  for (const [page, additions] of Object.entries(clientContent.additions)) {
    if (!Array.isArray(additions)) missing.push(`Laiba's ${page} additions`);
  }
  return missing;
}
