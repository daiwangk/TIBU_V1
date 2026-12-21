import { Link } from 'react-router-dom';

export default function HomeHero() {
  return (
    <section aria-labelledby="home-title" className="home-hero">
      <div className="hero-copy">
        <h1 id="home-title"><span>Find your local </span><span>favourites</span></h1>
        <p className="hero-description">
          Discover small shops and makers near you.
        </p>
        <Link to="/search?tab=products" className="hero-action self-start">Browse products</Link>
      </div>
      <svg className="hero-market" viewBox="16 15 278 211" aria-hidden="true" focusable="false">
        <use href="/home-market.svg#market" width="320" height="240" />
      </svg>
    </section>
  );
}
