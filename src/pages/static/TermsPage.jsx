import { clientContent, policySections } from '../../lib/clientContent';
import StaticPage from './StaticPage';

export default function TermsPage() {
  const sections = policySections(clientContent.policies.terms);

  return (
    <StaticPage
      title="Terms & Conditions"
      draft={sections.length === 0}
      sections={sections}
      additions={clientContent.additions.terms}
      missingMessage={sections.length === 0 ? 'Terms and conditions are not configured.' : undefined}
    />
  );
}
