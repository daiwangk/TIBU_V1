import * as supabase from './supabase/index.js';

const useSupabase = import.meta.env.VITE_DATA_SOURCE === 'supabase';
const allowMock = !import.meta.env.PROD || import.meta.env.MODE === 'mock';

if (!allowMock && !useSupabase) {
  throw new Error('Production requires VITE_DATA_SOURCE=supabase');
}

const useMock = allowMock && !useSupabase;
const impl = useMock ? await import('./mock/index.js') : supabase;

export const dataSource = useMock ? 'mock' : 'supabase';

export function loadGrievanceService() {
  return useMock ? import('./mock/grievance.js') : import('./supabase/grievance.js');
}

export function loadAccountDeletionService() {
  return useMock ? import('./mock/accountDeletion.js') : import('./supabase/accountDeletion.js');
}

export function loadQuoteService() {
  return useMock ? import('./mock/quotes.js') : import('./supabase/quotes.js');
}

export const {
  listCategories,
  getCategory,
  searchBusinesses,
  searchProducts,
  getBusinessBySlug,
  getProductById,
  listReviews,
  getMyReview,
  saveMyReview,
  deleteMyReview,
  getSession,
  onAuthChange,
  signUp,
  signIn,
  signOut,
  sendPasswordReset,
  updatePassword,
  resendConfirmation,
  getMe,
  updateMe,
  uploadAvatar,
  revealContact,
  getSavedIds,
  listSavedBusinesses,
  listSavedProducts,
  setSaved,
  trackView,
  listRecent,
  listConnected,
  becomeSeller,
  getMyBusiness,
  saveMyBusiness,
  saveMyContacts,
  uploadBusinessImage,
  removeBusinessImage,
  listMyProducts,
  saveProduct,
  deleteProduct,
  uploadProductImage,
  removeProductImage,
  addVideo,
  removeVideo,
  getSubmitChecklist,
  submitForReview,
  setAvailableToday,
  getMyStats,
  countUnreadApplications,
  listApplications,
  getApplication,
  decideApplication,
  sendEnquiry,
  findMyThread,
  listMyThreads,
  getThread,
  sendMessage,
  markThreadRead,
  listDigestShops,
  listNotifications,
  markNotificationsRead,
  getUnreadCounts,
  savePushSubscription,
  deletePushSubscription,
} = impl;
