import Button from '../../components/ui/Button';

export default function HomeHero() {
  return (
    <section aria-labelledby="home-title" className="home-hero">
      <div className="hero-copy">
        <h1 id="home-title">Find your local favourites</h1>
        <p className="hero-description">
          Browse handmade and home-cooked finds.
        </p>
        <div className="hero-actions">
          <Button to="/search?tab=products" className="hero-action">Browse products</Button>
        </div>
      </div>
      <svg className="hero-market" viewBox="0 0 320 240" aria-hidden="true" focusable="false">
        <use href="/home-market.svg#market" />
      </svg>
    </section>
  );
}
