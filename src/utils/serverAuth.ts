import "server-only";
import { cookies } from "next/headers";
import { UserRoles } from "./firebase";
import {
  getAdminAuth,
  getAdminDb,
  hasServiceAccountCredentials,
} from "@/lib/server/firebaseAdmin";
import { logger } from "./logger";

export const SESSION_COOKIE_NAME = "__session";
const SESSION_EXPIRES_IN_MS = 5 * 24 * 60 * 60 * 1000;
const ID_TOKEN_MAX_AGE_SECONDS = 60 * 60;

export interface VerifiedSessionUser {
  uid: string;
  email: string | null;
  role: string;
}

export function getSessionCookieMaxAgeSeconds(): number {
  return hasServiceAccountCredentials()
    ? Math.floor(SESSION_EXPIRES_IN_MS / 1000)
    : ID_TOKEN_MAX_AGE_SECONDS;
}

export async function createServerSessionCookie(
  idToken: string,
): Promise<string> {
  if (!hasServiceAccountCredentials()) {
    return idToken;
  }
  return getAdminAuth().createSessionCookie(idToken, {
    expiresIn: SESSION_EXPIRES_IN_MS,
  });
}

async function fetchUserRole(uid: string): Promise<string> {
  try {
    const snap = await getAdminDb().collection("users").doc(uid).get();
    if (snap.exists) {
      const role = snap.data()?.role;
      if (typeof role === "string" && role.length > 0) {
        return role;
      }
    }
  } catch (error) {
    logger.warn(
      "serverAuth",
      `Unable to read role for user ${uid}; defaulting to standard user`,
      error,
    );
  }

  return UserRoles.USER;
}

export async function verifyIdTokenAndGetUser(
  idToken: string,
): Promise<VerifiedSessionUser | null> {
  if (!idToken) return null;
  try {
    const decoded = await getAdminAuth().verifyIdToken(idToken);
    const claimRole =
      typeof decoded.role === "string" ? decoded.role : undefined;
    const role = claimRole ?? (await fetchUserRole(decoded.uid));

    return {
      uid: decoded.uid,
      email: decoded.email ?? null,
      role,
    };
  } catch (error) {
    logger.error("serverAuth", "Failed to verify Firebase ID token", error);
    return null;
  }
}

export async function verifySessionToken(
  token: string,
): Promise<VerifiedSessionUser | null> {
  if (!token) return null;

  if (hasServiceAccountCredentials()) {
    try {
      const decoded = await getAdminAuth().verifySessionCookie(token, true);
      const claimRole =
        typeof decoded.role === "string" ? decoded.role : undefined;
      const role = claimRole ?? (await fetchUserRole(decoded.uid));
      return {
        uid: decoded.uid,
        email: decoded.email ?? null,
        role,
      };
    } catch (error) {
      logger.warn(
        "serverAuth",
        "Session cookie verification failed; attempting ID token verification",
        error,
      );
    }
  }

  return verifyIdTokenAndGetUser(token);
}

export async function getSessionUser(): Promise<VerifiedSessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    return await verifySessionToken(token);
  } catch (error) {
    logger.warn("serverAuth", "Failed to read session cookie", error);
    return null;
  }
}

export async function requireAuth(): Promise<VerifiedSessionUser> {
  const user = await getSessionUser();
  if (!user) {
    throw new Error("Unauthorized: Authentication required.");
  }
  return user;
}

export async function requireAdmin(): Promise<VerifiedSessionUser> {
  const user = await requireAuth();
  if (user.role !== UserRoles.ADMIN && user.role !== UserRoles.SUPER_ADMIN) {
    throw new Error("Forbidden: Admin privileges required.");
  }
  return user;
}
