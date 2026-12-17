import { Link } from 'react-router-dom';

export default function HomeHero() {
  return (
    <section aria-labelledby="home-title" className="home-hero">
      <div className="hero-copy">
        <h1 id="home-title">Find your local favourites</h1>
        <p className="hero-description">
          Discover small shops and makers near you.
        </p>
        <div className="hero-actions">
          <Link to="/search?tab=products" className="hero-action">Browse products</Link>
        </div>
      </div>
      <svg className="hero-market" viewBox="0 0 320 240" aria-hidden="true" focusable="false">
        <use href="/home-market.svg#market" />
      </svg>
    </section>
  );
}
