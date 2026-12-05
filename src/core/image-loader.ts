/** next/image loader: our /media files resize through the media route (?width=). */
export default function mediaImageLoader({ src, width }: { src: string; width: number; quality?: number }): string {
  if (!src) return "";
  if (src.startsWith("/media/")) return `${src}${src.includes("?") ? "&" : "?"}width=${Math.min(width || 800, 3840)}`;
  return src;
}
