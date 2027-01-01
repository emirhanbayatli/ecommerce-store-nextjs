import "server-only";
import { App, cert, getApps, initializeApp } from "firebase-admin/app";
import { Auth, getAuth } from "firebase-admin/auth";
import { Firestore, getFirestore } from "firebase-admin/firestore";
import { logger } from "@/utils/logger";

export function hasServiceAccountCredentials(): boolean {
  return Boolean(process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim());
}

export function getAdminApp(): App {
  const existing = getApps();
  if (existing.length > 0) {
    return existing[0];
  }

  const rawKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY?.trim();
  if (rawKey) {
    try {
      const parsed = JSON.parse(rawKey) as {
        project_id?: string;
        client_email?: string;
        private_key?: string;
      };
      return initializeApp({
        credential: cert({
          projectId: parsed.project_id || process.env.NEXT_PUBLIC_PROJECT_ID,
          clientEmail: parsed.client_email,
          privateKey: parsed.private_key?.replace(/\\n/g, "\n"),
        }),
        projectId: parsed.project_id || process.env.NEXT_PUBLIC_PROJECT_ID,
      });
    } catch (error) {
      logger.error(
        "firebaseAdmin",
        "Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY; falling back to projectId initialization",
        error,
      );
    }
  }

  return initializeApp({
    projectId: process.env.NEXT_PUBLIC_PROJECT_ID,
  });
}

export function getAdminAuth(): Auth {
  return getAuth(getAdminApp());
}

export function getAdminDb(): Firestore {
  return getFirestore(getAdminApp());
}
