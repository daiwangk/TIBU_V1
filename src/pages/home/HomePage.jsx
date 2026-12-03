import HomeHero from './HomeHero';
import LocationPrompt from './LocationPrompt';
import SectionHeader from '../../components/SectionHeader';
import CategoryShortcuts from '../../components/CategoryShortcuts';
import NewBusinessesSection from './NewBusinessesSection';
import NewProductsSection from './NewProductsSection';
import AvailableTodaySection from './AvailableTodaySection';
import NearYouSection from './NearYouSection';

/**
 * Home `/` — brand header, search, hero band, category shortcuts and discovery rows.
 */
export default function HomePage() {
  return (
    <main className="flex w-full min-w-0 max-w-full flex-col gap-6 overflow-x-hidden pb-6">
      <HomeHero />
      <LocationPrompt />
      <section aria-label="Shop by category" className="flex flex-col gap-2 w-full min-w-0">
        <SectionHeader title="Shop by category" />
        <CategoryShortcuts />
      </section>
      <NewBusinessesSection />
      <NewProductsSection />
      <AvailableTodaySection />
      <NearYouSection />
    </main>
  );
}
