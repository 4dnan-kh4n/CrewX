export function isAdminUsername(username, adminEmail) {
  if (!adminEmail) return false;
  const normalized = username.trim().toLowerCase();
  return normalized === 'amin@crewx' || normalized === 'admin@crewx' || normalized === adminEmail.trim().toLowerCase();
}
