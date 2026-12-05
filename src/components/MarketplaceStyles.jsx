import stylesheet from '../styles/marketplace.css?url&no-inline';

/** Keep the marketplace presentation stylesheet on the routes that use it. */
export default function MarketplaceStyles() {
  return <link rel="stylesheet" href={stylesheet} />;
}
