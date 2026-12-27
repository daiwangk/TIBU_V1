import Button from '../../components/ui/Button';
import { clientContent } from '../../lib/clientContent';
import { useAuthStore } from '../../stores/auth';
import { useGrievanceConfig } from '../../queries/grievance';
import StaticPage from './StaticPage';

const { supportEmail, grievanceOfficer } = clientContent;
const sections = (onlineReporting) => [
  {
    heading: 'How to make a complaint',
    paragraphs: [
      ...(onlineReporting ? ['Use Report on a product, business or message thread and describe what happened. Keep the complaint ID shown after you submit.'] : []),
      'Email the Grievance Officer. Include the relevant link, what happened, and your complaint ID if you have one.',
    ],
  },
  {
    heading: 'When to expect a response',
    list: ['Acknowledgement within 24 hours', 'Resolution within 15 days'],
  },
];

export default function GrievancePage() {
  const signedIn = useAuthStore((state) => state.status === 'authenticated');
  const { data: config } = useGrievanceConfig();
  return (
    <StaticPage title="Grievance Redressal" sections={sections(Boolean(config))}>
      <section className="flex flex-col gap-2 rounded-card-lg border border-border bg-lavender p-5">
        <h2 className="font-heading text-lg font-bold text-ink">Grievance Officer</h2>
        <p>{grievanceOfficer.name}</p>
        <p>{grievanceOfficer.designation}</p>
        <a className="control-focus flex min-h-11 w-fit max-w-full items-center text-primary underline" href={`mailto:${supportEmail}`}>{supportEmail}</a>
      </section>
      {signedIn && config && <Button to="/profile/complaints" variant="secondary">My complaints</Button>}
    </StaticPage>
  );
}
