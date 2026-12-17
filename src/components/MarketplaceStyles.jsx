import '../styles/detail-layout.css';
import stylesheet from '../styles/marketplace.css?url&no-inline';

/** Load on marketplace routes and retain the stylesheet when their loading UI unmounts. */
export default function MarketplaceStyles() {
  return <link rel="stylesheet" href={stylesheet} precedence="default" />;
}
