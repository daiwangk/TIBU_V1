import { lazy, Suspense } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuthStore } from '../../stores/auth';
import homePolish from '../../styles/home-polish.css?url&no-inline';
import { Link } from 'react-router-dom';
import { useProductSearch } from '../../queries/catalog';
import { useSearchOrigin } from '../../stores/location';
import HomeHero from './HomeHero';
import { useLocationStore, useVisibleLocation } from '../../stores/location';
import SectionHeader from '../../components/SectionHeader';
import CategoryShortcuts from '../../components/CategoryShortcuts';
import NewBusinessesSection from './NewBusinessesSection';
import NewProductsSection from './NewProductsSection';
import AvailableTodaySection from './AvailableTodaySection';
const NearYouSection = lazy(() => import('./NearYouSection'));

const LocationPrompt = lazy(() => import('./LocationPrompt'));

function LocalPrompt() {
  const asked = useLocationStore(s => s.asked);
  const empty = useVisibleLocation(s => s.lat == null);
  return <Suspense fallback={!asked && empty ? <div aria-hidden="true" className="location-prompt" /> : null}>
    <LocationPrompt />
  </Suspense>;
}

const Introduction = lazy(() => import('../welcome/Introduction'));
const direct = typeof window !== 'undefined' && !window.location.search && !window.location.hash && window.location.pathname === '/';

function FirstVisit() {
  const { key } = useLocation();
  const guest = useAuthStore(s => s.status === 'guest' && !s.sessionVersion);
  if (!direct || key !== 'default' || !guest) return null;
  try {
    if (localStorage.getItem('tibu.welcome.v1')) return null;
  } catch { return null; }
  return <Suspense fallback={null}><Introduction /></Suspense>;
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
      <FirstVisit />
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
