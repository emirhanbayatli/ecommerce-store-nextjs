"use server";

import { getAdminDb } from "@/lib/server/firebaseAdmin";
import { getSessionUser } from "@/utils/serverAuth";
import { logger } from "@/utils/logger";

export async function getWishlistAction(): Promise<string[]> {
  try {
    const user = await getSessionUser();
    if (!user) {
      return [];
    }
    const snap = await getAdminDb().collection("users").doc(user.uid).get();
    if (!snap.exists) {
      return [];
    }
    const raw = snap.data()?.wishlist;
    if (!Array.isArray(raw)) {
      return [];
    }
    return raw.filter(
      (id): id is string => typeof id === "string" && id.trim().length > 0,
    );
  } catch (error) {
    logger.warn("wishlist", "Failed to fetch user wishlist", error);
    return [];
  }
}

export async function toggleWishlistServerAction(
  productId: string,
): Promise<{ success: boolean; wishlist: string[] }> {
  const cleanId = typeof productId === "string" ? productId.trim() : "";
  if (!cleanId) {
    return { success: false, wishlist: [] };
  }

  try {
    const user = await getSessionUser();
    if (!user) {
      return { success: false, wishlist: [] };
    }

    const db = getAdminDb();
    const userRef = db.collection("users").doc(user.uid);
    const updatedList = await db.runTransaction(async (tx) => {
      const snap = await tx.get(userRef);
      const currentRaw = snap.exists ? snap.data()?.wishlist : [];
      const current = Array.isArray(currentRaw)
        ? currentRaw.filter(
            (id): id is string =>
              typeof id === "string" && id.trim().length > 0,
          )
        : [];
      const exists = current.includes(cleanId);
      const next = exists
        ? current.filter((id) => id !== cleanId)
        : [...current, cleanId];

      if (snap.exists) {
        tx.update(userRef, { wishlist: next });
      } else {
        tx.set(userRef, { uid: user.uid, wishlist: next }, { merge: true });
      }
      return next;
    });

    return { success: true, wishlist: updatedList };
  } catch (error) {
    logger.error("wishlist", "Failed to toggle wishlist item", error);
    return { success: false, wishlist: [] };
  }
}
