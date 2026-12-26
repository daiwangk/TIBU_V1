import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { homeCategories } from '../../assets/categories';
import CategoryArt from '../../components/CategoryArt';
import ImagePlaceholder from '../../components/ui/ImagePlaceholder';
import DistanceScope from '../../components/DistanceScope';
import { useInfiniteProductSearch, useInfiniteBusinessSearch } from '../../queries/catalog';

/** Observe the current results cache only. The tab panel owns the network request. */
export default function CategoryLead({ category, categories, tagline, tab, params }) {
  const { slug, name } = category;
  const rail = useRef(null);
  const products = useInfiniteProductSearch(params, { enabled: false });
  const shops = useInfiniteBusinessSearch(params, { enabled: false });
  const results = tab === 'products' ? products : shops;
  const photos = (results.data?.pages[0] ?? []).map(p => p.imageUrl || p.bannerUrl || p.logoUrl).filter(Boolean).slice(0, 3);
  useLayoutEffect(() => {
    const node = rail.current;
    const current = node.querySelector('[aria-current]');
    if (!current) return;
    node.scrollLeft += current.getBoundingClientRect().left - node.getBoundingClientRect().left -
      (node.clientWidth - current.offsetWidth) / 2;
  }, [slug, categories]);
  const search = new URLSearchParams({ cat: params.category, tab });
  if (params.availableToday) search.set('today', '1');
  if (params.radiusKm !== undefined) search.set('scope', params.radiusKm ?? 'city');
  if (params.sort) search.set('sort', params.sort);
  if (params.minPrice !== undefined || params.maxPrice !== undefined) search.set('price', (params.minPrice ?? '') + '-' + (params.maxPrice ?? ''));
  return (
    <>
      <Link className="category-find control-focus" to={'/search?' + search}><Search size={18} aria-hidden="true"/>Search {name}</Link>
      <nav className="collection-rail no-scrollbar" aria-label="Categories" ref={rail}>
        {homeCategories(categories).map(c => (
          <Link key={c.slug} className="control-focus" to={'/category/' + c.slug} aria-current={c.slug === slug ? 'page' : undefined}>
            <span><CategoryArt slug={c.slug}/></span>{c.name}
          </Link>
        ))}
      </nav>
      {tagline && <section className="category-banner" data-tint={slug}>
        <div><h1 className="category-banner-title">{name}</h1><p className="category-banner-tagline">{tagline}</p></div>
        <div className="collection-art" aria-hidden="true">
          {photos.length ? photos.map((src,i) => <ImagePlaceholder key={src+i} src={src} alt="" width={240} height={240} eager fallback={<CategoryArt slug={slug}/>}/>) :
            <CategoryArt slug={slug}/>}
        </div>
      </section>}
      <DistanceScope />
    </>
  );
}
