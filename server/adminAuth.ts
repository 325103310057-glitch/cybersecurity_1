export type AuthoritativeRole = 'super_admin' | 'student';

/**
 * Strict, immutable two-account administrator allowlist.
 * Evaluated strictly server-side against cryptographically verified Firebase ID tokens.
 */
export const AUTHORIZED_ADMIN_EMAILS: readonly string[] = Object.freeze([
  '325103310057@gvpce.ac.in',
  'dheerajchukka886@gmail.com',
]);

const AUTHORIZED_ADMIN_EMAIL_SET = new Set(AUTHORIZED_ADMIN_EMAILS);

export interface TokenClaimsLike {
  uid?: string;
  email?: unknown;
  email_verified?: unknown;
}

export function normalizeVerifiedEmail(claims: TokenClaimsLike | null | undefined): string | null {
  if (!claims || claims.email_verified !== true || typeof claims.email !== 'string') {
    return null;
  }
  const normalized = claims.email.trim().toLowerCase();
  return normalized || null;
}

export function isAuthorizedAdminToken(claims: TokenClaimsLike | null | undefined): boolean {
  const email = normalizeVerifiedEmail(claims);
  if (!email) return false;
  return AUTHORIZED_ADMIN_EMAIL_SET.has(email);
}

export function isAuthorizedAdminEmailAddress(email: string | null | undefined): boolean {
  if (typeof email !== 'string') return false;
  return AUTHORIZED_ADMIN_EMAIL_SET.has(email.trim().toLowerCase());
}

export function resolveRoleFromToken(claims: TokenClaimsLike | null | undefined): AuthoritativeRole {
  return isAuthorizedAdminToken(claims) ? 'super_admin' : 'student';
}

export function evaluateAdminAccess(claims: TokenClaimsLike | null | undefined): {
  allowed: boolean;
  status: 200 | 401 | 403;
  role: AuthoritativeRole;
  error?: string;
} {
  if (!claims || !claims.uid) {
    return {
      allowed: false,
      status: 401,
      role: 'student',
      error: 'Authentication token required.',
    };
  }
  if (!isAuthorizedAdminToken(claims)) {
    return {
      allowed: false,
      status: 403,
      role: 'student',
      error: 'Administrator access is strictly restricted to authorized accounts.',
    };
  }
  return {
    allowed: true,
    status: 200,
    role: 'super_admin',
  };
}
