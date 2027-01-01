import "server-only";
import { put } from "@vercel/blob";

function getBlobReadWriteToken(): string {
  const token = process.env.BLOB_READ_WRITE_TOKEN?.trim();
  if (!token) {
    throw new Error("BLOB_READ_WRITE_TOKEN environment variable is not set");
  }
  return token;
}

interface VercelBlobProps {
  formData: FormData;
  rawData: Record<string, unknown>;
  id: string;
}

const MAX_ALLOWED_IMAGE_SIZE = 4.5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = [".png", ".jpeg", ".jpg", ".webp"];

function hasAllowedExtension(fileName: string): boolean {
  const lower = fileName.toLowerCase();
  return ALLOWED_IMAGE_TYPES.some((ext) => lower.endsWith(ext));
}

function getExtension(file: File): string {
  const match = file.name.match(/\.(png|jpeg|jpg|webp)$/i);
  return match ? match[1].toLowerCase() : "jpg";
}

export async function vercelBlobPutAction({
  formData,
  rawData,
  id,
}: VercelBlobProps) {
  const images = formData.getAll("images") as File[];
  const thumbnail = formData.get("thumbnail") as File | null;
  const imageUrls: string[] = [];
  let thumbnailUrl = "";

  const hasImages = images.some((img) => img && img.size > 0);
  const hasThumbnail = Boolean(thumbnail && thumbnail.size > 0);
  if (!hasImages && !hasThumbnail) {
    return {
      success: true,
      message: "No images to upload.",
      inputs: { ...rawData },
      data: {
        images: imageUrls,
        thumbnail: thumbnailUrl,
      },
    };
  }

  for (const image of images) {
    if (image && image.size > 0) {
      if (!hasAllowedExtension(image.name)) {
        return {
          success: false,
          message: "Please upload valid product images.",
          inputs: { ...rawData },
          errors: {
            images: ["Allowed image formats: .png, .jpeg, .jpg, .webp."],
          },
        };
      }
      if (image.size > MAX_ALLOWED_IMAGE_SIZE) {
        return {
          success: false,
          message: "Product image exceeds maximum allowed size of 4.5 MB.",
          inputs: { ...rawData },
          errors: {
            images: ["Maximum allowed size is 4.5 MB."],
          },
        };
      }
    }
  }

  if (thumbnail && thumbnail.size > 0) {
    if (!hasAllowedExtension(thumbnail.name)) {
      return {
        success: false,
        message: "Please upload a valid product thumbnail.",
        inputs: { ...rawData },
        errors: {
          thumbnail: ["Allowed thumbnail formats: .png, .jpeg, .jpg, .webp."],
        },
      };
    }
    if (thumbnail.size > MAX_ALLOWED_IMAGE_SIZE) {
      return {
        success: false,
        message: "Product thumbnail exceeds maximum allowed size of 4.5 MB.",
        inputs: { ...rawData },
        errors: {
          thumbnail: ["Maximum allowed size is 4.5 MB."],
        },
      };
    }
  }

  const token = getBlobReadWriteToken();

  for (let i = 0; i < images.length; i++) {
    const image = images[i];
    if (image && image.size > 0) {
      const imageName = `${id}-full-${Date.now()}-${i}.${getExtension(image)}`;
      const imagePutBlob = await put(imageName, image, {
        access: "public",
        token,
      });
      imageUrls.push(imagePutBlob.url);
    }
  }

  if (thumbnail && thumbnail.size > 0) {
    const thumbnailName = `${id}-thumb-${Date.now()}.${getExtension(thumbnail)}`;
    const thumbnailPutBlob = await put(thumbnailName, thumbnail, {
      access: "public",
      token,
    });
    thumbnailUrl = thumbnailPutBlob.url;
  }

  return {
    success: true,
    message: "Product images and thumbnail uploaded successfully.",
    inputs: { ...rawData },
    data: {
      images: imageUrls,
      thumbnail: thumbnailUrl,
    },
  };
}
