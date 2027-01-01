"use server";

import { z } from "zod";
import { getAdminDb } from "@/lib/server/firebaseAdmin";
import { getSessionUser } from "@/utils/serverAuth";
import { logger } from "@/utils/logger";

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

const addressSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1, "Label is required.").max(40),
  fullName: z.string().trim().min(2, "Full name is required.").max(100),
  phone: z.string().trim().max(25).optional(),
  line1: z.string().trim().min(3, "Address line is required.").max(150),
  line2: z.string().trim().max(150).optional(),
  city: z.string().trim().min(2, "City is required.").max(80),
  state: z.string().trim().max(80).optional(),
  postalCode: z.string().trim().min(3, "Postal code is required.").max(20),
  country: z.string().trim().min(2, "Country is required.").max(60),
  isDefault: z.boolean().optional(),
});

function sanitizeAddresses(raw: unknown): SavedAddress[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .filter((entry): entry is Record<string, unknown> => Boolean(entry) && typeof entry === "object")
    .map((entry) => ({
      id: String(entry.id ?? ""),
      label: String(entry.label ?? "Home"),
      fullName: String(entry.fullName ?? ""),
      phone: String(entry.phone ?? ""),
      line1: String(entry.line1 ?? ""),
      line2: String(entry.line2 ?? ""),
      city: String(entry.city ?? ""),
      state: String(entry.state ?? ""),
      postalCode: String(entry.postalCode ?? ""),
      country: String(entry.country ?? ""),
      isDefault: Boolean(entry.isDefault),
    }))
    .filter((addr) => addr.id.length > 0);
}

export async function getUserAddressesAction(): Promise<SavedAddress[]> {
  const user = await getSessionUser();
  if (!user) {
    return [];
  }
  try {
    const snap = await getAdminDb().collection("users").doc(user.uid).get();
    if (!snap.exists) {
      return [];
    }
    return sanitizeAddresses(snap.data()?.addresses);
  } catch (error) {
    logger.error("addresses", "Failed loading user addresses", error);
    return [];
  }
}

export async function saveUserAddressAction(
  input: Omit<SavedAddress, "id"> & { id?: string },
): Promise<{ success: boolean; message: string; addresses: SavedAddress[] }> {
  const user = await getSessionUser();
  if (!user) {
    return {
      success: false,
      message: "Please sign in to manage addresses.",
      addresses: [],
    };
  }

  const parsed = addressSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid address fields.",
      addresses: [],
    };
  }

  try {
    const db = getAdminDb();
    const userRef = db.collection("users").doc(user.uid);
    const updated = await db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      const current = snap.exists ? sanitizeAddresses(snap.data()?.addresses) : [];
      const targetId = parsed.data.id?.trim() || `addr_${Date.now()}`;
      const shouldBeDefault =
        Boolean(parsed.data.isDefault) || current.length === 0;

      const record: SavedAddress = {
        id: targetId,
        label: parsed.data.label,
        fullName: parsed.data.fullName,
        phone: parsed.data.phone ?? "",
        line1: parsed.data.line1,
        line2: parsed.data.line2 ?? "",
        city: parsed.data.city,
        state: parsed.data.state ?? "",
        postalCode: parsed.data.postalCode,
        country: parsed.data.country,
        isDefault: shouldBeDefault,
      };

      const exists = current.some((addr) => addr.id === targetId);
      const merged = exists
        ? current.map((addr) => (addr.id === targetId ? record : addr))
        : [...current, record];

      const normalized = shouldBeDefault
        ? merged.map((addr) => ({ ...addr, isDefault: addr.id === targetId }))
        : merged;

      tx.set(
        userRef,
        { uid: user.uid, addresses: normalized },
        { merge: true },
      );
      return normalized;
    });

    return {
      success: true,
      message: "Address saved successfully.",
      addresses: updated,
    };
  } catch (error) {
    logger.error("addresses", "Failed saving user address", error);
    return {
      success: false,
      message: "Unable to save address right now.",
      addresses: [],
    };
  }
}

export async function deleteUserAddressAction(
  addressId: string,
): Promise<{ success: boolean; message: string; addresses: SavedAddress[] }> {
  const user = await getSessionUser();
  if (!user) {
    return { success: false, message: "Unauthorized.", addresses: [] };
  }
  try {
    const db = getAdminDb();
    const userRef = db.collection("users").doc(user.uid);
    const updated = await db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      const current = snap.exists ? sanitizeAddresses(snap.data()?.addresses) : [];
      const remaining = current.filter((addr) => addr.id !== addressId);
      if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
        remaining[0] = { ...remaining[0], isDefault: true };
      }
      tx.set(userRef, { uid: user.uid, addresses: remaining }, { merge: true });
      return remaining;
    });

    return {
      success: true,
      message: "Address deleted.",
      addresses: updated,
    };
  } catch (error) {
    logger.error("addresses", "Failed deleting user address", error);
    return {
      success: false,
      message: "Unable to delete address right now.",
      addresses: [],
    };
  }
}

export async function setDefaultAddressAction(
  addressId: string,
): Promise<{ success: boolean; message: string; addresses: SavedAddress[] }> {
  const user = await getSessionUser();
  if (!user) {
    return { success: false, message: "Unauthorized.", addresses: [] };
  }
  try {
    const db = getAdminDb();
    const userRef = db.collection("users").doc(user.uid);
    const updated = await db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      const current = snap.exists ? sanitizeAddresses(snap.data()?.addresses) : [];
      const next = current.map((addr) => ({
        ...addr,
        isDefault: addr.id === addressId,
      }));
      tx.set(userRef, { uid: user.uid, addresses: next }, { merge: true });
      return next;
    });

    return {
      success: true,
      message: "Default address updated.",
      addresses: updated,
    };
  } catch (error) {
    logger.error("addresses", "Failed updating default address", error);
    return {
      success: false,
      message: "Unable to update default address.",
      addresses: [],
    };
  }
}
