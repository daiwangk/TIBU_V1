import { clientContent, isPublishedPolicy } from '../../lib/clientContent';
import StaticPage from './StaticPage';

export default function TermsPage() {
  const policy = clientContent.policies.terms;

  return (
    <StaticPage
      title="Terms & Conditions"
      draft={!isPublishedPolicy(policy)}
      intro={policy.intro}
      sections={policy.sections}
      lastUpdated={policy.lastUpdated}
      additions={clientContent.additions.terms}
      missingMessage={policy.sections.length === 0 ? 'Terms and conditions are not configured.' : undefined}
    />
  );
}
