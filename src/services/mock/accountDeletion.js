import { AppError } from '../errors.js';

export async function isAccountDeletionAvailable() {
  return false;
}

export async function deleteMyAccount() {
  throw new AppError('validation', 'Account deletion requires a signed-in account.');
}

export async function clearDeletedAccountSession() {}

export function watchDiscoveryRevision() {
  return () => {};
}
