// Only navigation identifiers are stored, never form answers, credentials or drafts.
export function readNavigation(key, storage) {
  try { const value = JSON.parse((storage ?? globalThis.sessionStorage)?.getItem(key) || 'null'); return value && typeof value === 'object' && !Array.isArray(value) ? value : {}; }
  catch { return {}; }
}
export function writeNavigation(key, value, storage) {
  try { (storage ?? globalThis.sessionStorage)?.setItem(key, JSON.stringify(value)); } catch { /* Browsing still works if storage is unavailable. */ }
}
export function clearNavigation(key, storage) {
  try { (storage ?? globalThis.sessionStorage)?.removeItem(key); } catch { /* Storage may be disabled. */ }
}
export const adminNavigationKey = userId => `crewx.admin.navigation.${userId}`;
export const formNavigationKey = userId => `crewx.admin.form.${userId}`;
export const vendorNavigationKey = userId => `crewx.vendor.event.${userId}`;
