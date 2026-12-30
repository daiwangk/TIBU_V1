import { expect, it } from 'vitest';
import { clientContent, isPublishedPolicy } from './clientContent.js';

it('keeps the supplied Privacy sections, contact and approved anonymisation wording', () => {
  const { privacy } = clientContent.policies;
  expect(privacy.sections).toHaveLength(15);
  expect(privacy.lastUpdated).toBe('2026-12-07');
  expect(isPublishedPolicy(privacy)).toBe(true);
  expect(privacy.sections[9].paragraphs).toContain('When we retain a complaint or review after account deletion, we take reasonable steps to remove details that identify the deleted user.');
  expect(privacy.sections[14].paragraphs).toContain('Website: https://thetibu.in');
  expect(JSON.stringify(privacy)).not.toContain('https://tibu.in');
});

it('keeps all six Terms sections gated pending the heading and date', () => {
  const { terms } = clientContent.policies;
  expect(terms.sections).toHaveLength(6);
  expect(terms.intro).toBe('Final draft for advocate review');
  expect(terms.lastUpdated).toBe('');
  expect(isPublishedPolicy(terms)).toBe(false);
});
