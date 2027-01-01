"use server";

import { z } from "zod";
import {
  getAdminAuth,
  getAdminDb,
  hasServiceAccountCredentials,
} from "@/lib/server/firebaseAdmin";
import { getSessionUser } from "@/utils/serverAuth";
import { logger } from "@/utils/logger";

const profileSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(2, "First name must be at least 2 characters.")
    .max(50, "First name must not exceed 50 characters."),
  lastName: z
    .string()
    .trim()
    .min(2, "Last name must be at least 2 characters.")
    .max(50, "Last name must not exceed 50 characters."),
  phone: z
    .string()
    .trim()
    .max(25, "Phone number must not exceed 25 characters.")
    .refine(
      (val) => val === "" || /^[+\d\s()-]{7,25}$/.test(val),
      "Please enter a valid phone number.",
    )
    .optional(),
});

export interface UpdateProfileResult {
  success: boolean;
  message: string;
  profile?: {
    firstName: string;
    lastName: string;
    fullName: string;
    phone: string;
  };
}

export async function updateUserProfileAction(input: {
  firstName: string;
  lastName: string;
  phone?: string;
}): Promise<UpdateProfileResult> {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return {
      success: false,
      message: "Please sign in to update your profile.",
    };
  }

  const parsed = profileSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? "Invalid profile data.",
    };
  }

  const firstName = parsed.data.firstName;
  const lastName = parsed.data.lastName;
  const fullName = `${firstName} ${lastName}`.trim();
  const phone = parsed.data.phone ?? "";

  try {
    await getAdminDb().collection("users").doc(sessionUser.uid).set(
      {
        uid: sessionUser.uid,
        firstName,
        lastName,
        fullName,
        phone,
        updatedAt: new Date().toISOString(),
      },
      { merge: true },
    );

    if (hasServiceAccountCredentials()) {
      try {
        await getAdminAuth().updateUser(sessionUser.uid, {
          displayName: fullName,
        });
      } catch (error) {
        logger.warn(
          "profile",
          `Updated Firestore profile for ${sessionUser.uid} but failed to sync displayName`,
          error,
        );
      }
    }

    return {
      success: true,
      message: "Profile updated successfully.",
      profile: { firstName, lastName, fullName, phone },
    };
  } catch (error) {
    logger.error("profile", "Failed to update user profile", error);
    return {
      success: false,
      message: "Unable to update your profile right now.",
    };
  }
}
