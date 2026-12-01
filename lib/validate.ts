// One email shape for the whole site, so a malformed address is
// caught at the first check instead of slipping through. The shape
// is the same one checkout already used: something before the @,
// something after it, and a dot with something after that.
// "a@b" and "a@b." do not pass, and neither does "a b@c.d".
export function isValidEmail(rawEmail: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail.trim());
}
