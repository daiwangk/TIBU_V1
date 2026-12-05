import Button from '../../components/ui/Button';

export default function HomeHero() {
  return (
    <section aria-labelledby="home-title" className="home-hero">
      <div className="hero-copy">
        <h1 id="home-title">Find your next favourite, close to home.</h1>
        <p className="hero-description">
          Handmade, home-cooked and one-of-a-kind finds from local sellers.
        </p>
        <div className="hero-actions">
          <Button to="/search" className="hero-action">Explore local finds</Button>
          <p className="hero-note">Support local</p>
        </div>
      </div>
      <svg className="hero-market" viewBox="0 0 320 240" aria-hidden="true" focusable="false">
        <use href="/home-market.svg#market" />
      </svg>
    </section>
  );
}
