import { clerkClient, clerkMiddleware, getAuth } from '@clerk/express';
import crypto from 'node:crypto';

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

// ---------------------------------------------------------------------------
// Fixed-credential admin login (username + password), maximum two accounts.
// Configured via ADMIN_USERS="username1:password1,username2:password2".

const MAX_ADMIN_ACCOUNTS = 2;

function parseAdminUsers() {
  const raw = process.env.ADMIN_USERS || '';
  return raw
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean)
    .slice(0, MAX_ADMIN_ACCOUNTS)
    .map((entry) => {
      const idx = entry.indexOf(':');
      if (idx <= 0) return null;
      return {
        username: entry.slice(0, idx),
        password: entry.slice(idx + 1),
      };
    })
    .filter((acct) => acct && acct.username && acct.password);
}

function credentialEquals(expected, provided) {
  const a = crypto.createHash('sha256').update(String(expected)).digest();
  const b = crypto.createHash('sha256').update(String(provided)).digest();
  return crypto.timingSafeEqual(a, b);
}

export function resolveAdminLogin(req) {
  const accounts = parseAdminUsers();
  const configured = accounts.length > 0;

  const header = req.headers['authorization'] || '';
  const [scheme, encoded] = header.split(' ');
  if (scheme !== 'Basic' || !encoded) {
    return { isAdmin: false, username: null, configured, accounts: accounts.length };
  }

  let decoded = '';
  try {
    decoded = Buffer.from(encoded, 'base64').toString('utf8');
  } catch {
    return { isAdmin: false, username: null, configured, accounts: accounts.length };
  }

  const sep = decoded.indexOf(':');
  if (sep < 0) {
    return { isAdmin: false, username: null, configured, accounts: accounts.length };
  }

  const username = decoded.slice(0, sep);
  const password = decoded.slice(sep + 1);
  const account = accounts.find((acct) => credentialEquals(acct.username, username));
  const isAdmin = Boolean(account && credentialEquals(account.password, password));

  return {
    isAdmin,
    username: isAdmin ? username : null,
    configured,
    accounts: accounts.length,
  };
}

export function requireAdminLogin(req, res, next) {
  const status = resolveAdminLogin(req);
  if (!status.isAdmin) {
    res.set('WWW-Authenticate', 'Basic realm="mangalashtak-admin", charset="UTF-8"');
    return res.status(401).json({
      error: status.configured
        ? 'Invalid admin username or password.'
        : 'Admin login is not configured. Set ADMIN_USERS on the server as username1:password1,username2:password2.',
    });
  }
  req.adminLogin = status;
  return next();
}
