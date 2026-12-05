import "server-only";
import crypto from "crypto";
import path from "path";

export function getCloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "";
  const apiKey = process.env.CLOUDINARY_API_KEY || "";
  const apiSecret = process.env.CLOUDINARY_API_SECRET || "";
  if (!cloudName || !apiKey || !apiSecret) return null;
  return { cloudName, apiKey, apiSecret };
}

export function cloudinaryAssetUrl(filename: string, width?: number): string {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "";
  if (!cloudName) return "";
  const transforms = width && width > 0 ? `w_${Math.min(width, 3840)},c_limit,f_auto,q_auto` : "f_auto,q_auto";
  return `https://res.cloudinary.com/${cloudName}/image/upload/${transforms}/vappods/${encodeURIComponent(filename)}`;
}

export async function uploadBufferToCloudinary(buf: Buffer, filename: string, mimeType: string): Promise<string | null> {
  const cfg = getCloudinaryConfig();
  if (!cfg) return null;

  const stem = path.basename(filename, path.extname(filename));
  const publicId = `vappods/${stem}`;
  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign = `overwrite=true&public_id=${publicId}&timestamp=${timestamp}`;
  const signature = crypto.createHash("sha1").update(paramsToSign + cfg.apiSecret).digest("hex");

  const form = new FormData();
  form.append("file", new Blob([new Uint8Array(buf)], { type: mimeType }), filename);
  form.append("api_key", cfg.apiKey);
  form.append("timestamp", String(timestamp));
  form.append("public_id", publicId);
  form.append("overwrite", "true");
  form.append("signature", signature);

  const res = await fetch(`https://api.cloudinary.com/v1_1/${cfg.cloudName}/image/upload`, {
    method: "POST",
    body: form,
  });
  const data = (await res.json()) as { secure_url?: string; error?: { message?: string } };
  if (!res.ok || !data.secure_url) {
    throw new Error(data.error?.message || "Cloudinary upload failed.");
  }
  return data.secure_url;
}
