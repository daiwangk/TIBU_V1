import { expect, it } from 'vitest';
import { clientContent, isPublishedPolicy, missingClientContent } from './clientContent.js';

it('keeps the supplied Privacy sections, contact and approved anonymisation wording', () => {
  const { privacy } = clientContent.policies;
  expect(privacy.sections).toHaveLength(15);
  expect(privacy.lastUpdated).toBe('2026-12-07');
  expect(isPublishedPolicy(privacy)).toBe(true);
  expect(privacy.sections[9].paragraphs).toContain('When we retain a complaint or review after account deletion, we take reasonable steps to remove details that identify the deleted user.');
  expect(privacy.sections[14].paragraphs).toContain('Website: https://thetibu.in');
  expect(JSON.stringify(privacy)).not.toContain('https://tibu.in');
});

it('keeps all six Terms sections with the approved date and no review heading', () => {
  const { terms } = clientContent.policies;
  expect(terms.sections).toHaveLength(6);
  expect(terms.intro).toBeUndefined();
  expect(terms.lastUpdated).toBe('2026-12-30');
  expect(isPublishedPolicy(terms)).toBe(true);
  expect(missingClientContent()).toEqual([]);
  expect(clientContent.contentConsent.version).toBe('2026-12-07-v1');
  expect(JSON.stringify(clientContent)).not.toMatch(/https?:\/\/tibu\.in|advocate review/i);
});
