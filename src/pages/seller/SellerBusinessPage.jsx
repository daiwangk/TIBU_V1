import { toast } from 'sonner';
import BasicsStep from './onboarding/BasicsStep';
import BrandingStep from './onboarding/BrandingStep';
import ContactStep from './onboarding/ContactStep';
import LocationStep from './onboarding/LocationStep';
import SellerPage from './SellerPage';

/** One editable part of the shop: a heading and a bordered card holding its form. */
function Section({ id, title, hint, children }) {
  return (
    <section aria-labelledby={id} className="seller-section grid grid-cols-1 items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div>
        <h2 tabIndex={-1} id={id} className="seller-title text-2xl font-bold text-primary">{title}</h2>
        {hint && <p className="font-body text-xs text-muted">{hint}</p>}
      </div>
      <div className="min-w-0 rounded-card border border-border bg-surface p-3 sm:p-4">{children}</div>
    </section>
  );
}

/**
 * /seller/business — edit everything from onboarding on one scrolling page. Each section keeps its own
 * form and Save button (the same forms as the onboarding steps), so a change in one never waits on
 * another. Photos in Branding save as soon as they are chosen. Edits are allowed at any status (D23).
 */
export default function SellerBusinessPage() {
  const saved = section => () => toast.success(section + ' saved');

  return (
    <SellerPage title="Edit business">
      {(business) => (
        <>
          <nav aria-label="Business details" className="flex flex-wrap gap-2">
            {['Basics', 'Location', 'Contact', 'Branding'].map(name => (
              <a key={name} href={'#edit-' + name.toLowerCase()} onClick={event => {
                event.preventDefault();
                document.getElementById('edit-' + name.toLowerCase())?.focus();
              }} className="control-focus inline-flex min-h-11 items-center rounded-full bg-lavender px-4 font-semibold text-primary">{name}</a>
            ))}
          </nav>
          <Section id="edit-basics" title="Basics">
            <BasicsStep business={business} onSaved={saved('Business details')} submitLabel="Save changes" />
          </Section>
          <Section id="edit-location" title="Location and delivery">
            <LocationStep business={business} onSaved={saved('Location and delivery')} submitLabel="Save changes" />
          </Section>
          <Section id="edit-contact" title="Contact" hint="Customers only see these numbers after they log in.">
            <ContactStep business={business} onSaved={saved('Contact details')} submitLabel="Save changes" />
          </Section>
          <Section id="edit-branding" title="Photos" hint="Saved as soon as you choose them.">
            <BrandingStep business={business} onSaved={saved('Photos')} showFooter={false} />
          </Section>
        </>
      )}
    </SellerPage>
  );
}
