import privacyContent from './privacyContent.js';
import termsContent from './termsContent.js';

/**
 * @typedef {{ heading: string, paragraphs?: string[], list?: string[] }} ContentSection
 * @typedef {{ draft: boolean, intro?: string, lastUpdated: string, sections: ContentSection[] }} PolicyContent
 * @typedef {{
 *   supportEmail: string|null,
 *   grievanceOfficer: { name: string, designation: string },
 *   contentConsent: { version: string, text: string, draft: boolean },
 *   policies: Record<'privacy'|'terms', PolicyContent>,
 *   additions: Record<'help'|'privacy'|'terms', ContentSection[]|null>,
 * }} ClientContent
 */

/** @type {ClientContent} */
export const clientContent = {
  supportEmail: 'hey.tibu@gmail.com',
  grievanceOfficer: {
    name: 'Laiba Merchant',
    designation: 'Founder & Grievance Officer',
  },
  contentConsent: {
    version: '2026-12-07-v1',
    text: 'I confirm that I own this content or have the necessary rights and permissions to provide it and allow Tibu to display it as part of the relevant listing or platform feature. I am responsible for its accuracy and lawfulness.',
    draft: false,
  },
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
  if (!clientContent.grievanceOfficer.name.trim()) missing.push('Grievance Officer name');
  if (!clientContent.grievanceOfficer.designation.trim()) missing.push('Grievance Officer designation');
  if (!clientContent.contentConsent.text.trim()) missing.push('seller content consent wording');
  if (clientContent.contentConsent.draft || !clientContent.contentConsent.version.trim()) missing.push('approved seller content consent version');
  if (!isPublishedPolicy(clientContent.policies.privacy)) missing.push('Privacy copy');
  if (!isPublishedPolicy(clientContent.policies.terms)) missing.push('Terms copy');
  for (const [page, additions] of Object.entries(clientContent.additions)) {
    if (!Array.isArray(additions)) missing.push(`Laiba's ${page} additions`);
  }
  return missing;
}
