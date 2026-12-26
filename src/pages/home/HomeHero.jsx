import { Link } from 'react-router-dom';
import small from '../../assets/market-320.webp';
import large from '../../assets/market-768.webp';

export default function HomeHero() {
  // The native link can already have keyboard focus on a slow first load.
  const resume = document.activeElement?.id === 'first-browse';
  return (
    <section aria-labelledby="home-title" className="home-hero">
      <div className="hero-copy">
        <h1 id="home-title">Find your local favourites</h1>
        <p className="hero-description">Discover small shops and makers near you.</p>
        <Link ref={resume ? link => link?.focus({ preventScroll: true }) : null} to="/search?tab=products" className="hero-action self-start">Browse products</Link>
      </div>
      <picture className="hero-market">
        <source media="(width >= 768px)" srcSet={large} />
        <img src={small} width="320" height="320" alt="" fetchPriority="high" />
      </picture>
    </section>
  );
}
