import { supabase } from "@/integrations/supabase/client";

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const MAX_REFERENCE_MB = 8;

export function checkImage(file: File, maxMb: number): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return "Please choose a JPG, PNG, WEBP or GIF image.";
  if (file.size > maxMb * 1024 * 1024) return `Please choose an image smaller than ${maxMb} MB.`;
  return null;
}

/** Resize to fit within maxSide and re-encode as WebP for fast loading. */
export async function optimizeImage(file: File, maxSide = 1600, quality = 0.85): Promise<Blob> {
  if (file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/webp", quality));
    return blob ?? file;
  } catch {
    return file;
  }
}

export async function uploadReference(file: File): Promise<string> {
  const err = checkImage(file, MAX_REFERENCE_MB);
  if (err) throw new Error(err);
  const blob = await optimizeImage(file, 1800);
  const ext =
    blob.type === "image/webp" ? "webp" : (file.type.split("/")[1] ?? "jpg").replace("jpeg", "jpg");
  const path = `uploads/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("references")
    .upload(path, blob, { contentType: blob.type || file.type });
  if (error)
    throw new Error("We couldn't upload your image. Please try again or send it on WhatsApp.");
  return path;
}

/** Admin only: uploads to the media bucket and returns the public URL served by the app. */
export async function uploadMedia(file: File, folder: string): Promise<string> {
  const err = checkImage(file, 10);
  if (err) throw new Error(err);
  const blob = await optimizeImage(file, 1800);
  const ext =
    blob.type === "image/webp" ? "webp" : (file.type.split("/")[1] ?? "jpg").replace("jpeg", "jpg");
  const path = `${folder}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from("media")
    .upload(path, blob, { contentType: blob.type || file.type });
  if (error) throw new Error(`Upload failed: ${error.message}`);
  return `/api/public/media/${path}`;
}
