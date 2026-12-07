// src/queries/keys.js — params always inside the key so changes refetch
export const qk = {
  categories: ['categories'],
  businesses: (params) => ['businesses', params],
  products: (params) => ['products', params],
  business: (slug, near) => ['business', slug, near ?? null],
  product: (id, near) => ['product', id, near ?? null],
  reviews: (businessId, page) => ['reviews', businessId, page],
  me: ['me'], saved: ['saved'], savedBusinesses: ['savedBusinesses'], savedProducts: ['savedProducts'], recent: ['recent'], connected: ['connected'],
  myBusiness: ['myBusiness'], myProducts: ['myProducts'],
  myReview: (businessId) => ['myReview', businessId],
  applications: (status) => ['applications', status], application: (id) => ['application', id],
  threads: (as) => ['threads', as], thread: (id) => ['thread', id], myThread: (businessId) => ['myThread', businessId],
  notifications: ['notifications'], unread: ['unread'], myStats: ['myStats'],
  grievanceConfig: ['grievanceConfig'],
  complaints: ['complaints'],
  complaintList: (admin, userId, status, targetType) => ['complaints', userId, admin, status, targetType],
  complaintHistory: (userId, id, offset) => ['complaints', userId, 'history', id, offset],
};
