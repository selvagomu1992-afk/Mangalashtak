import { clerkClient, clerkMiddleware, getAuth } from '@clerk/express';

export function isClerkConfigured() {
  return Boolean(
    process.env.CLERK_SECRET_KEY &&
      process.env.CLERK_SECRET_KEY.trim().length > 0 &&
      process.env.CLERK_PUBLISHABLE_KEY &&
      process.env.CLERK_PUBLISHABLE_KEY.trim().length > 0
  );
}

export function createClerkMiddleware() {
  if (!isClerkConfigured()) {
    return (_req, _res, next) => next();
  }
  return clerkMiddleware();
}

export function getOptionalUserId(req) {
  if (!isClerkConfigured()) return null;
  try {
    const auth = getAuth(req);
    return auth?.userId || null;
  } catch {
    return null;
  }
}

export function requireApiAuth(req, res, next) {
  if (!isClerkConfigured()) {
    return res.status(503).json({
      error: 'Clerk authentication is not configured on the server. Add CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY to Server/.env.',
    });
  }

  const auth = getAuth(req);
  if (!auth?.userId) {
    return res.status(401).json({
      error: 'Authentication required. Please sign in with Clerk.',
    });
  }

  req.clerkUserId = auth.userId;
  return next();
}

function parseCsvEnv(value) {
  return String(value || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export async function resolveAdminStatus(req) {
  const auth = getAuth(req);
  const userId = auth?.userId || req.clerkUserId;
  if (!userId) {
    return { isAdmin: false, userId: null, email: null, configured: false };
  }

  const adminIds = parseCsvEnv(process.env.ADMIN_CLERK_IDS);
  const adminEmails = parseCsvEnv(process.env.ADMIN_EMAILS).map((e) => e.toLowerCase());
  const configured = adminIds.length > 0 || adminEmails.length > 0;

  if (adminIds.includes(userId)) {
    return { isAdmin: true, userId, email: null, configured: true };
  }

  if (auth?.sessionClaims?.metadata?.role === 'admin') {
    return { isAdmin: true, userId, email: null, configured: true };
  }

  try {
    const user = await clerkClient.users.getUser(userId);
    const primaryEmail =
      user.emailAddresses?.find((e) => e.id === user.primaryEmailAddressId)
        ?.emailAddress ||
      user.emailAddresses?.[0]?.emailAddress ||
      null;

    const hasAdminMetadata = user.publicMetadata?.role === 'admin';
    const hasAdminEmail = Boolean(
      primaryEmail && adminEmails.includes(primaryEmail.toLowerCase())
    );

    return {
      isAdmin: hasAdminMetadata || hasAdminEmail,
      userId,
      email: primaryEmail,
      configured: configured || hasAdminMetadata,
    };
  } catch {
    return { isAdmin: false, userId, email: null, configured };
  }
}

export async function requireAdmin(req, res, next) {
  return requireApiAuth(req, res, async () => {
    const status = await resolveAdminStatus(req);
    if (!status.isAdmin) {
      return res.status(403).json({
        error: status.configured
          ? 'Admin access denied for this account.'
          : 'No admin account is configured yet. Add your email to ADMIN_EMAILS or your Clerk user ID to ADMIN_CLERK_IDS in Server/.env, or set publicMetadata.role = "admin" in Clerk.',
        userId: status.userId,
        email: status.email,
      });
    }
    req.adminStatus = status;
    return next();
  });
}
