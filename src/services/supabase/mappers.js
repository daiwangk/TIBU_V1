/**
 * Map DB / RPC rows → contract shapes. Money conversion lives here only (AGENTS §3).
 * Never map contact columns.
 */

import { detailsFromDb } from './details.js';

/**
 * @param {number|null|undefined} paise
 * @returns {number}
 */
export function paiseToRupees(paise) {
  return Math.round(Number(paise || 0) / 100);
}

/**
 * @param {number|null|undefined} rupees
 * @returns {number}
 */
export function rupeesToPaise(rupees) {
  return Math.round(Number(rupees || 0) * 100);
}

/**
 * Prefer a database/RPC distance over the adapter's haversine fallback.
 * @param {{ distance_m?: number|null }|null|undefined} row
 * @param {number|null|undefined} fallback
 * @returns {number|null}
 */
function mapDistanceM(row, fallback) {
  if (row?.distance_m != null) return Number(row.distance_m);
  return fallback == null ? null : fallback;
}

/**
 * @template {{ sort_order?: number|null }} T
 * @param {T[]|null|undefined} rows
 * @returns {T[]}
 */
export function bySortOrder(rows) {
  return [...(rows ?? [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0),
  );
}

/**
 * @param {{ id?: string, url?: string }|null|undefined} row
 * @returns {{ id: string, url: string }|null}
 */
export function mapImage(row) {
  if (!row?.id || !row?.url) return null;
  return { id: String(row.id), url: String(row.url) };
}

/**
 * @param {object|null|undefined} row
 * @returns {{ id: string, instagramUrl: string, shortcode: string, caption: string }|null}
 */
export function mapVideo(row) {
  if (!row?.id || !row?.shortcode) return null;
  return {
    id: String(row.id),
    instagramUrl: String(row.instagram_url ?? ''),
    shortcode: String(row.shortcode),
    caption: String(row.caption ?? ''),
  };
}

/**
 * @param {object} row category row with optional `parent: { slug }` or `parent_slug`
 * @returns {{ slug: string, name: string, parentSlug: string|null, sortOrder: number }}
 */
export function mapCategory(row) {
  const parentSlug =
    row.parent_slug
    ?? row.parent?.slug
    ?? null;
  return {
    slug: String(row.slug),
    name: String(row.name),
    parentSlug: parentSlug == null ? null : String(parentSlug),
    sortOrder: Number(row.sort_order ?? 0),
  };
}

/**
 * @param {object} row search_businesses RPC or businesses table row
 * @param {number|null} [distanceM] haversine fallback when `row.distance_m` is absent
 * @returns {import('../contract.js').BusinessSummary}
 */
export function mapBusinessSummary(row, distanceM) {
  const categorySlug = row.category_slug ?? row.categories?.slug ?? '';
  const categoryName = row.category_name ?? row.categories?.name ?? '';
  const dist = mapDistanceM(row, distanceM);

  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    categorySlug: String(categorySlug),
    categoryName: String(categoryName),
    logoUrl: row.logo_url ?? null,
    bannerUrl: row.banner_url ?? null,
    locality: String(row.locality ?? ''),
    city: String(row.city ?? 'Mumbai'),
    distanceM: dist,
    rating: Number(row.rating_avg ?? row.rating ?? 0),
    reviewCount: Number(row.rating_count ?? row.review_count ?? 0),
    availableToday: Boolean(row.available_today),
    deliveryAvailable: Boolean(row.delivery_available),
    pickupAvailable: Boolean(row.pickup_available),
    approvedAt: row.approved_at == null ? null : String(row.approved_at),
  };
}

/**
 * @param {object} row search_products RPC row
 * @param {number|null} [distanceM] haversine fallback when `row.distance_m` is absent
 * @returns {import('../contract.js').ProductSummary}
 */
export function mapProductSummaryFromSearch(row, distanceM) {
  const dist = mapDistanceM(row, distanceM);

  return {
    id: String(row.id),
    name: String(row.name),
    price: paiseToRupees(row.price_paise),
    imageUrl: row.image_url ?? null,
    categorySlug: String(row.category_slug ?? ''),
    availableToday: Boolean(row.available_today),
    businessId: String(row.business_id),
    businessSlug: String(row.business_slug),
    businessName: String(row.business_name),
    businessLogoUrl: row.business_logo_url ?? null,
    businessRating: Number(row.rating_avg ?? 0),
    locality: String(row.locality ?? ''),
    distanceM: dist,
    createdAt: String(row.created_at ?? ''),
  };
}

/**
 * Nested product under a business detail select.
 *
 * @param {object} row
 * @param {object} business summary fields from parent
 * @param {number|null} [distanceM]
 * @returns {import('../contract.js').ProductSummary|null}
 */
export function mapProductSummaryNested(row, business, distanceM) {
  if (!row || row.is_active === false) return null;

  const images = bySortOrder(row.product_images).map(mapImage).filter(Boolean);
  // products has no category_slug column: product override (embed) ?? business category.
  const categorySlug =
    row.categories?.slug
    ?? business.categorySlug
    ?? '';

  return {
    id: String(row.id),
    name: String(row.name),
    price: paiseToRupees(row.price_paise),
    imageUrl: images[0]?.url ?? null,
    categorySlug: String(categorySlug),
    availableToday: Boolean(row.available_today),
    businessId: String(business.id),
    businessSlug: String(business.slug),
    businessName: String(business.name),
    businessLogoUrl: business.logoUrl ?? null,
    businessRating: Number(business.rating ?? 0),
    locality: String(business.locality ?? ''),
    distanceM: mapDistanceM(row, distanceM),
    createdAt: String(row.created_at ?? ''),
  };
}

/**
 * @param {number|string|null|undefined} year
 * @returns {number|null}
 */
function mapEstablishedYear(year) {
  return year == null ? null : Number(year);
}

/**
 * @param {object} row businesses nested select
 * @param {number|null} [distanceM]
 * @returns {import('../contract.js').BusinessDetail}
 */
export function mapBusinessDetail(row, distanceM) {
  const summary = mapBusinessSummary(row, distanceM);
  const images = bySortOrder(row.business_images).map(mapImage).filter(Boolean);
  const videos = bySortOrder(row.business_videos).map(mapVideo).filter(Boolean);
  const products = bySortOrder(row.products)
    .map((p) => mapProductSummaryNested(p, summary, summary.distanceM))
    .filter(Boolean);

  return {
    ...summary,
    description: String(row.description ?? ''),
    addressText: String(row.address_text ?? ''),
    images,
    videos,
    products,
    deliveryTime: row.delivery_time ?? null,
    establishedYear: mapEstablishedYear(row.established_year),
  };
}

/**
 * @param {object} row products nested select with businesses(...)
 * @param {number|null} [distanceM]
 * @param {{ includeInactive?: boolean }} [options]
 * @returns {import('../contract.js').ProductDetail|null}
 */
export function mapProductDetail(row, distanceM, options = {}) {
  if (!row || (row.is_active === false && !options.includeInactive)) return null;
  const biz = row.businesses;
  if (!biz) return null;

  const rowDistanceM = mapDistanceM(row, undefined);
  const business = mapBusinessSummary(biz, rowDistanceM ?? distanceM);
  const resolvedDistanceM = rowDistanceM ?? business.distanceM;
  const images = bySortOrder(row.product_images).map(mapImage).filter(Boolean);
  const categorySlug =
    row.categories?.slug
    ?? business.categorySlug
    ?? '';

  return {
    id: String(row.id),
    name: String(row.name),
    price: paiseToRupees(row.price_paise),
    imageUrl: images[0]?.url ?? null,
    categorySlug: String(categorySlug),
    availableToday: Boolean(row.available_today),
    businessId: String(business.id),
    businessSlug: String(business.slug),
    businessName: String(business.name),
    businessLogoUrl: business.logoUrl ?? null,
    businessRating: Number(business.rating ?? 0),
    locality: String(business.locality ?? ''),
    distanceM: resolvedDistanceM,
    createdAt: String(row.created_at ?? ''),
    description: String(row.description ?? ''),
    images,
    details: detailsFromDb(row.details),
    business,
    // v1.2 effective values: product override ?? business. `??`, never `||` — false is a real value (D37).
    deliveryAvailable: Boolean(row.delivery_available ?? biz.delivery_available),
    pickupAvailable: Boolean(row.pickup_available ?? biz.pickup_available),
    deliveryTime: row.delivery_time ?? biz.delivery_time ?? null,
  };
}

/**
 * @param {object} row
 * @param {string|null|undefined} currentUserId
 * @returns {import('../contract.js').Review}
 */
export function mapReview(row, currentUserId = null) {
  return {
    id: String(row.id),
    businessId: String(row.business_id),
    reviewerName: String(row.reviewer_name ?? 'Tibu user'),
    rating: Number(row.rating),
    body: String(row.body ?? ''),
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? ''),
    isMine: Boolean(currentUserId && row.user_id === currentUserId),
  };
}

/**
 * Map the business_contacts embed on an admin query row → ContactInfo.
 * Allowed only on admin shapes (CONTRACT §1 rule 7, §6).
 * @param {object|object[]|null|undefined} raw
 * @returns {{ phone: string|null, whatsapp: string|null }|null}
 */
export function mapAdminContactInfo(raw) {
  const row = Array.isArray(raw) ? raw[0] : raw;
  if (!row) return null;
  return { phone: row.phone ?? null, whatsapp: row.whatsapp ?? null };
}

/**
 * Map an `admin_list_businesses` RPC row → ApplicationRow.
 * Note: the RPC return table declares the PK as `id` (not `business_id`); we rename it here.
 * SQL wins over CONTRACT naming — mapper handles the rename (per AGENTS §3 rule 2).
 *
 * @param {object} row
 * @returns {import('../contract.js').ApplicationRow}
 */
export function mapApplicationRow(row) {
  return {
    businessId: String(row.id),
    name: String(row.name ?? ''),
    slug: String(row.slug ?? ''),
    status: row.status,
    categoryName: row.category_name ?? null,
    ownerName: row.owner_name ?? null,
    ownerEmail: String(row.owner_email ?? ''),
    phone: row.phone ?? null,
    whatsapp: row.whatsapp ?? null,
    instagramHandle: row.instagram_handle ?? null,
    locality: row.locality ?? null,
    submittedAt: row.submitted_at ? String(row.submitted_at) : null,
    productCount: Number(row.product_count ?? 0),
  };
}

/**
 * Map a `my_enquiries` RPC row → EnquiryThread (CONTRACT §6).
 *
 * @param {object} row
 * @returns {import('../contract.js').EnquiryThread}
 */
export function mapEnquiryThread(row) {
  const lastMessage = row.last_message ?? '';
  return {
    id: String(row.enquiry_id),
    businessId: row.business_id == null ? null : String(row.business_id),
    businessName: String(row.business_name ?? ''),
    customerName: String(row.customer_name ?? 'Customer'),
    productId: row.product_id ? String(row.product_id) : null,
    productName: row.product_name ? String(row.product_name) : null,
    status: row.status,
    lastMessageAt: String(row.last_message_at ?? ''),
    lastMessagePreview: lastMessage.slice(0, 80),
    unreadCount: Number(row.unread ?? 0),
  };
}

/**
 * Map an `enquiry_messages` table row → EnquiryMessage (CONTRACT §6).
 *
 * @param {object} row
 * @param {string|null|undefined} [currentUserId]
 * @returns {import('../contract.js').EnquiryMessage}
 */
export function mapEnquiryMessage(row, currentUserId) {
  return {
    id: String(row.id),
    threadId: String(row.enquiry_id),
    fromMe: Boolean(currentUserId && row.sender_id === currentUserId),
    ...(row.sender_id === null && { senderDeleted: true }),
    body: String(row.body ?? ''),
    createdAt: String(row.created_at ?? ''),
    readAt: row.read_at ? String(row.read_at) : null,
  };
}

/**
 * Map a `notifications` table row → Notification (CONTRACT §6).
 * Bigint ids become strings. `payload` is never returned.
 *
 * @param {object} row
 * @returns {import('../contract.js').Notification}
 */
export function mapNotification(row) {
  return {
    id: String(row.id),
    type: row.type,
    title: String(row.title ?? ''),
    body: String(row.body ?? ''),
    productUnavailable: row.payload?.product_unavailable,
    link: row.link == null || row.link === '' ? null : String(row.link),
    createdAt: String(row.created_at ?? ''),
    readAt: row.read_at ? String(row.read_at) : null,
  };
}

