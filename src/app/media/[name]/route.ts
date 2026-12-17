import { promises as fs } from "fs";
import path from "path";
import sharp from "sharp";
import { NextRequest } from "next/server";
import { cloudinaryAssetUrl } from "@/lib/cloudinary";

/**
 * GET /media/<filename>[?width=N&height=N&crop=center] — uploaded files.
 * Resized variants are generated once with sharp (webp when the browser accepts it)
 * and kept in MEDIA_DIR/.cache.
 */
const MEDIA_DIR = process.env.MEDIA_DIR || path.join(process.cwd(), "media");
const CACHE_DIR = path.join(MEDIA_DIR, ".cache");
const TYPES: Record<string, string> = {
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".svg": "image/svg+xml", ".avif": "image/avif",
  ".mp4": "video/mp4", ".webm": "video/webm", ".pdf": "application/pdf",
};
const IMMUTABLE = "public, max-age=31536000, immutable";

const clampDim = (v: string | null) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n > 0 ? Math.min(n, 3840) : 0;
};

export async function GET(req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const file = decodeURIComponent(name);
  if (!file || file.startsWith(".") || /[\\/]/.test(file)) return new Response("Not found", { status: 404 });
  const src = path.join(/*turbopackIgnore: true*/ MEDIA_DIR, file);
  let stat;
  try {
    stat = await fs.stat(/*turbopackIgnore: true*/ src);
  } catch {
    const cdn = cloudinaryAssetUrl(file, clampDim(req.nextUrl.searchParams.get("width")));
    if (cdn) return Response.redirect(cdn, 307);
    return new Response("Not found", { status: 404 });
  }
  if (!stat.isFile()) return new Response("Not found", { status: 404 });

  const ext = path.extname(file).toLowerCase();
  const sp = req.nextUrl.searchParams;
  const width = clampDim(sp.get("width"));
  const height = clampDim(sp.get("height"));
  const resizable = [".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif"].includes(ext);

  if (!resizable || (!width && !height)) {
    const body = await fs.readFile(/*turbopackIgnore: true*/ src);
    const type = resizable ? (await sharp(body).metadata().then((m) => (m.format ? `image/${m.format}` : null)).catch(() => null)) : null;
    return new Response(new Uint8Array(body), { headers: { "Content-Type": type || TYPES[ext] || "application/octet-stream", "Cache-Control": IMMUTABLE } });
  }

  const webp = (req.headers.get("accept") || "").includes("image/webp");
  const crop = sp.get("crop") === "center" && width && height;
  const key = `${file}__${width}x${height}${crop ? "c" : ""}.${webp ? "webp" : "img"}`;
  const cached = path.join(CACHE_DIR, key);
  try {
    const c = await fs.stat(cached);
    if (c.mtimeMs >= stat.mtimeMs) {
      const body = await fs.readFile(cached);
      return new Response(new Uint8Array(body), { headers: { "Content-Type": webp ? "image/webp" : await typeOf(body), "Cache-Control": IMMUTABLE, Vary: "Accept" } });
    }
  } catch {}

  let img = sharp(src, { animated: ext === ".gif" }).rotate().resize({
    width: width || undefined,
    height: height || undefined,
    fit: crop ? "cover" : "inside",
    withoutEnlargement: true,
  });
  if (webp) img = img.webp({ quality: 82 });
  const out = await img.toBuffer();
  await fs.mkdir(CACHE_DIR, { recursive: true });
  await fs.writeFile(cached, out).catch(() => {});
  return new Response(new Uint8Array(out), { headers: { "Content-Type": webp ? "image/webp" : await typeOf(out), "Cache-Control": IMMUTABLE, Vary: "Accept" } });
}

async function typeOf(buf: Buffer): Promise<string> {
  const m = await sharp(buf).metadata().catch(() => null);
  return m?.format ? `image/${m.format}` : "application/octet-stream";
}
