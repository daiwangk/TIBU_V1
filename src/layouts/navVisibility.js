// Keep persistent navigation off detail, chat, auth, seller, admin, and dev screens.
const hiddenRoute = /^\/(?:(?:p|b|dev|auth|enquiries)\/|(?:seller|admin)(?:\/|$)|login|signup|(?:forgot|reset)-password)/;

export function isBottomNavHidden(pathname) {
  return hiddenRoute.test(pathname);
}
