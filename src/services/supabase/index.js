
import {
  getBusinessBySlug,
  getCategory,
  getProductById,
  listCategories,
  listReviews,
  searchBusinesses,
  searchProducts,
} from './catalog.js';
import {
  getSession,
  onAuthChange,
  sendPasswordReset,
  signIn,
  signOut,
  signUp,
  updatePassword,
  resendConfirmation,
} from './auth.js';
import { getMe, updateMe, uploadAvatar } from './me.js';
import { revealContact } from './contact.js';
import { getSavedIds, listSavedBusinesses, listSavedProducts, setSaved } from './saved.js';
import { trackView, listRecent, listConnected } from './activity.js';
import { deletePushSubscription, savePushSubscription } from './push.js';
import { getUnreadCounts } from './unread.js';
import { deleteMyReview, getMyReview, saveMyReview } from './reviews.js';

export {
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
};
export { getSavedIds, listSavedBusinesses, listSavedProducts, setSaved };
export { trackView, listRecent, listConnected };
const loadSellerMethod = (name) => async (...args) => (await import('./seller.js'))[name](...args);
const loadAdminMethod = (name) => async (...args) => (await import('./admin.js'))[name](...args);
const loadEnquiryMethod = (name) => async (...args) => (await import('./enquiries.js'))[name](...args);

export const addVideo = loadSellerMethod('addVideo');
export const becomeSeller = loadSellerMethod('becomeSeller');
export const deleteProduct = loadSellerMethod('deleteProduct');
export const getMyBusiness = loadSellerMethod('getMyBusiness');
export const getMyStats = loadSellerMethod('getMyStats');
export const getSubmitChecklist = loadSellerMethod('getSubmitChecklist');
export const listMyProducts = loadSellerMethod('listMyProducts');
export const removeBusinessImage = loadSellerMethod('removeBusinessImage');
export const removeProductImage = loadSellerMethod('removeProductImage');
export const removeVideo = loadSellerMethod('removeVideo');
export const saveMyBusiness = loadSellerMethod('saveMyBusiness');
export const saveMyContacts = loadSellerMethod('saveMyContacts');
export const saveProduct = loadSellerMethod('saveProduct');
export const setAvailableToday = loadSellerMethod('setAvailableToday');
export const submitForReview = loadSellerMethod('submitForReview');
export const uploadBusinessImage = loadSellerMethod('uploadBusinessImage');
export const uploadProductImage = loadSellerMethod('uploadProductImage');
export const countUnreadApplications = loadAdminMethod('countUnreadApplications');
export const listApplications = loadAdminMethod('listApplications');
export const getApplication = loadAdminMethod('getApplication');
export const decideApplication = loadAdminMethod('decideApplication');
export const sendEnquiry = loadEnquiryMethod('sendEnquiry');
export const findMyThread = loadEnquiryMethod('findMyThread');
export const listMyThreads = loadEnquiryMethod('listMyThreads');
export const getThread = loadEnquiryMethod('getThread');
export const sendMessage = loadEnquiryMethod('sendMessage');
export const markThreadRead = loadEnquiryMethod('markThreadRead');

const loadInbox = (name) => async (...args) => (await import('./notifications.js'))[name](...args);
export const listDigestShops = loadInbox('listDigestShops');
export const listNotifications = loadInbox('listNotifications');
export const markNotificationsRead = loadInbox('markNotificationsRead');
export { getUnreadCounts };

export {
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
};

export { savePushSubscription, deletePushSubscription };
