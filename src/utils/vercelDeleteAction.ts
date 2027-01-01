"use server";
import { del } from "@vercel/blob";
import { requireAdmin } from "./serverAuth";

export async function vercelBlobDeleteAction(url: string) {
  await requireAdmin();
  if (!url || !url.startsWith("http")) {
    return;
  }

  try {
    await del(url, {
      token:
        process.env.BLOB_READ_WRITE_TOKEN ||
        process.env.NEXT_PUBLIC_BLOB_READ_WRITE_TOKEN,
    });
  } catch (error) {
    console.error("Error deleting image:", error);
  }
}
