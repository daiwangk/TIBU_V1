import { clientContent, isPublishedPolicy } from '../../lib/clientContent';
import StaticPage from './StaticPage';

export default function PrivacyPage() {
  const policy = clientContent.policies.privacy;

  return (
    <StaticPage
      title="Privacy & Security"
      draft={!isPublishedPolicy(policy)}
      intro={policy.intro}
      sections={policy.sections}
      lastUpdated={policy.lastUpdated}
      additions={clientContent.additions.privacy}
      missingMessage={policy.sections.length === 0 ? 'Privacy policy is not configured.' : undefined}
    />
  );
}
