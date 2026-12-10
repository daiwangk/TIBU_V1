import homePolish from '../../styles/home-polish.css?url&no-inline';
import { Link } from 'react-router-dom';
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
      <div className="flex flex-col gap-5">
        <HomeHero />
        <nav aria-label="Popular ways to browse" className="home-section">
          <div className="flex flex-wrap gap-2 px-screen">
            <Link className="control-focus inline-flex min-h-11 items-center rounded-full bg-mint px-3 text-sm font-bold text-ink" to="/search?tab=products&today=1">
              Available today
            </Link>
            <Link className="control-focus inline-flex min-h-11 items-center rounded-full bg-blush px-3 text-sm font-bold text-ink" to="/search?tab=products&cat=desserts">
              Cakes &amp; desserts
            </Link>
            <Link className="control-focus inline-flex min-h-11 items-center rounded-full bg-lavender px-3 text-sm font-bold text-ink" to="/search?tab=businesses">
              Shops
            </Link>
          </div>
        </nav>
        <LocationPrompt />
      </div>
      <section aria-label="Shop by category" className="home-section">
        <SectionHeader title="Shop by category" />
        <CategoryShortcuts />
      </section>
      <AvailableTodaySection />
      <NewProductsSection />
      <NewBusinessesSection />
      <NearYouSection />
      <footer className="home-section">
        <Link className="control-focus inline-flex min-h-11 items-center text-sm text-primary underline" to="/grievance-redressal">
          Grievance Redressal
        </Link>
      </footer>
    </main>
  );
}
