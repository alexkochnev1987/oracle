export function isSpreadLabOwner(email?: string | null, configured = process.env.ORACLE_LAB_EMAIL) {
  const allowed = configured?.trim().toLowerCase();
  return Boolean(allowed && email?.trim().toLowerCase() === allowed);
}
