import { lazy, Suspense } from 'react';
import homePolish from '../../styles/home-polish.css?url&no-inline';
import { Link } from 'react-router-dom';
import { useProductSearch } from '../../queries/catalog';

import HomeHero from './HomeHero';
import { useSearchOrigin, useLocationStore, useVisibleLocation } from '../../stores/location';
import SectionHeader from '../../components/SectionHeader';
import CategoryShortcuts from '../../components/CategoryShortcuts';
import NewBusinessesSection from './NewBusinessesSection';
import NewProductsSection from './NewProductsSection';
import AvailableTodaySection from './AvailableTodaySection';
const NearYouSection = lazy(() => import('./NearYouSection'));

const HomePrompts = lazy(() => import('./HomePrompts'));

function LocalPrompt() {
  const asked = useLocationStore(s => s.asked);
  const empty = useVisibleLocation(s => s.lat == null);
  return <Suspense fallback={!asked && empty ? <div aria-hidden="true" className="location-prompt" /> : null}>
    <HomePrompts />
  </Suspense>;
}


/**
 * Home `/` — brand header, search, hero band, category shortcuts and discovery rows.
 */
export default function HomePage() {
  const sort = useSearchOrigin() ? 'distance' : 'newest';
  const today = useProductSearch({ availableToday: true, limit: 8, sort });
  const todayUrl = `/search?tab=products&today=1&sort=${sort}`;
  return (
    <main className="home-page">
      <link rel="stylesheet" href={homePolish} data-home-styles />
      <div className="home-intro">
        <HomeHero />
        <section aria-label="Shop by category" className="home-section home-categories">
          <SectionHeader
            className="category-heading"
            title="Shop by category"
            viewAllTo="/search?tab=products"
          />
          <CategoryShortcuts />
        </section>
      </div>
      <NewProductsSection />
      <LocalPrompt />
      {sort === 'distance' && <Suspense fallback={null}><NearYouSection /></Suspense>}
      <NewBusinessesSection />
      <AvailableTodaySection query={today} viewAllTo={todayUrl} />
      <footer className="home-section">
        <Link className="control-focus inline-flex min-h-11 items-center text-sm text-primary underline" to="/grievance-redressal">
          Grievance Redressal
        </Link>
      </footer>
    </main>
  );
}
