import "server-only";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { doc, getDoc } from "firebase/firestore";
import { cookies } from "next/headers";
import { db, UserRoles } from "./firebase";

export const SESSION_COOKIE_NAME = "__session";

export interface VerifiedSessionUser {
  uid: string;
  email: string | null;
  role: string;
  idToken: string;
}

function ensureFirebaseAdmin() {
  if (getApps().length > 0) {
    return getApps()[0];
  }

  const serviceAccountRaw = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
  if (serviceAccountRaw) {
    const parsed = JSON.parse(serviceAccountRaw);
    return initializeApp({
      credential: cert(parsed),
      projectId: parsed.project_id || process.env.NEXT_PUBLIC_PROJECT_ID,
    });
  }

  return initializeApp({
    projectId: process.env.NEXT_PUBLIC_PROJECT_ID,
  });
}

async function fetchUserRole(uid: string, idToken: string): Promise<string> {
  const projectId = process.env.NEXT_PUBLIC_PROJECT_ID;
  if (projectId) {
    try {
      const res = await fetch(
        `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
          projectId,
        )}/databases/(default)/documents/users/${encodeURIComponent(uid)}`,
        {
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
          cache: "no-store",
        },
      );
      if (res.ok) {
        const json = (await res.json()) as {
          fields?: { role?: { stringValue?: string } };
        };
        const restRole = json.fields?.role?.stringValue;
        if (restRole) {
          return restRole;
        }
      }
    } catch {
      // Fallback to client Firestore SDK below
    }
  }

  try {
    const snap = await getDoc(doc(db, "users", uid));
    if (snap.exists()) {
      return (snap.data()?.role as string) || UserRoles.USER;
    }
  } catch {
    // Default to standard user role if document cannot be read
  }

  return UserRoles.USER;
}

export async function verifyIdTokenAndGetUser(
  idToken: string,
): Promise<VerifiedSessionUser | null> {
  if (!idToken) return null;
  try {
    ensureFirebaseAdmin();
    const decoded = await getAdminAuth().verifyIdToken(idToken);
    const claimRole =
      typeof decoded.role === "string" ? decoded.role : undefined;
    const role = claimRole ?? (await fetchUserRole(decoded.uid, idToken));

    return {
      uid: decoded.uid,
      email: decoded.email ?? null,
      role,
      idToken,
    };
  } catch (error) {
    console.error("Failed to verify Firebase ID token:", error);
    return null;
  }
}

export async function getSessionUser(): Promise<VerifiedSessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;
    return await verifyIdTokenAndGetUser(token);
  } catch {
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
