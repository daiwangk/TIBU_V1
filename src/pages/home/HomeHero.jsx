import { Link } from 'react-router-dom';
import small from '../../assets/market-320.webp';
import large from '../../assets/market-768.webp';

export default function HomeHero() {
  return (
    <section aria-labelledby="home-title" className="home-hero">
      <div className="hero-copy">
        <h1 id="home-title">Find your local favourites</h1>
        <p className="hero-description">Discover small shops and makers near you.</p>
        <Link to="/search?tab=products" className="hero-action self-start">Browse products</Link>
      </div>
      <img className="hero-market" src={small} srcSet={small + ' 320w, ' + large + ' 768w'}
        sizes="(max-width: 767px) 140px, (max-width: 1280px) 46vw, 580px"
        width="768" height="768" alt="" fetchPriority="high" />
    </section>
  );
}
