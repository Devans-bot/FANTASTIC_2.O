import type { SupabaseClient } from "@supabase/supabase-js";

export const SCREENSHOT_BUCKET = "order-screenshots";
export const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function validateScreenshotFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Only JPEG, PNG, and WEBP images are allowed.";
  }
  if (file.size > MAX_SCREENSHOT_BYTES) {
    return "Screenshot must be 5 MB or smaller.";
  }
  return null;
}

export async function compressImage(file: File): Promise<File> {
  const maxSide = 1600;
  const quality = 0.8;

  const bitmap = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("Failed to read image for compression."));
    };
    img.src = objectUrl;
  });

  let { width, height } = bitmap;
  if (width > maxSide || height > maxSide) {
    if (width >= height) {
      height = Math.round((height * maxSide) / width);
      width = maxSide;
    } else {
      width = Math.round((width * maxSide) / height);
      height = maxSide;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    return file;
  }
  ctx.drawImage(bitmap, 0, 0, width, height);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/jpeg", quality)
  );

  if (!blob) {
    return file;
  }

  const baseName = file.name.replace(/\.[^.]+$/, "");
  return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
}

export async function uploadOrderScreenshot(
  supabase: SupabaseClient,
  userId: string,
  file: File
): Promise<{ path: string | null; error: string | null }> {
  const validationError = validateScreenshotFile(file);
  if (validationError) {
    return { path: null, error: validationError };
  }

  let fileToUpload = file;
  try {
    fileToUpload = await compressImage(file);
  } catch {
    fileToUpload = file;
  }

  if (fileToUpload.size > MAX_SCREENSHOT_BYTES) {
    return { path: null, error: "Compressed image still exceeds 5 MB limit." };
  }

  const safeName = fileToUpload.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const uuid = crypto.randomUUID();
  const objectPath = `${userId}/${uuid}-${safeName}`;

  const { error } = await supabase.storage
    .from(SCREENSHOT_BUCKET)
    .upload(objectPath, fileToUpload, {
      contentType: fileToUpload.type,
      upsert: false,
    });

  if (error) {
    return { path: null, error: error.message };
  }

  return { path: objectPath, error: null };
}

export async function deleteOrderScreenshot(
  supabase: SupabaseClient,
  path: string
): Promise<void> {
  if (!path) return;
  await supabase.storage.from(SCREENSHOT_BUCKET).remove([path]);
}

export async function getSignedScreenshotUrl(
  supabase: SupabaseClient,
  path: string,
  expiresInSeconds = 600
): Promise<string | null> {
  if (!path) return null;
  const { data, error } = await supabase.storage
    .from(SCREENSHOT_BUCKET)
    .createSignedUrl(path, expiresInSeconds);

  if (error || !data?.signedUrl) {
    return null;
  }
  return data.signedUrl;
}
