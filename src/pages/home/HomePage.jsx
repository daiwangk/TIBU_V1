import homePolish from '../../styles/home-polish.css?url&no-inline';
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
    <main className="home-page">
      <link rel="stylesheet" href={homePolish} data-home-styles />
      <HomeHero />
      <LocationPrompt />
      <section aria-label="Shop by category" className="home-section">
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
