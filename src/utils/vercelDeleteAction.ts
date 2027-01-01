"use server";
import { del } from "@vercel/blob";
import { requireAdmin } from "./serverAuth";
import { logger } from "./logger";

export async function vercelBlobDeleteAction(url: string) {
  await requireAdmin();
  if (!url || !url.startsWith("http")) {
    return;
  }

  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (!token) {
    logger.error(
      "vercelDeleteAction",
      "BLOB_READ_WRITE_TOKEN environment variable is not set",
    );
    throw new Error("BLOB_READ_WRITE_TOKEN environment variable is not set");
  }

  try {
    await del(url, { token });
  } catch (error) {
    logger.error("vercelDeleteAction", `Error deleting image ${url}`, error);
  }
}
