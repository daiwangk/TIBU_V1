import { clientContent, policySections } from '../../lib/clientContent';
import StaticPage from './StaticPage';

export default function PrivacyPage() {
  const sections = policySections(clientContent.policies.privacy);

  return (
    <StaticPage
      title="Privacy & Security"
      draft={sections.length === 0}
      sections={sections}
      additions={clientContent.additions.privacy}
      missingMessage={sections.length === 0 ? 'Privacy policy is not configured.' : undefined}
    />
  );
}
