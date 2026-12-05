import { imageUrl } from "@/lib/theme/settings";

const STEPS = [352, 832, 1200, 1920, 2560, 3840];

/**
 * `image | image_url: width: W | image_tag: …` equivalent.
 * `src` may be a `shopify://shop_images/…` ref or a CDN URL.
 */
export function ShopImage({
  src,
  width = 1200,
  alt = "",
  className,
  loading = "lazy",
  sizes,
  imgWidth,
  imgHeight,
  style,
  fetchPriority,
}: {
  src: string;
  width?: number;
  alt?: string;
  className?: string;
  loading?: "lazy" | "eager";
  sizes?: string;
  imgWidth?: number;
  imgHeight?: number;
  style?: React.CSSProperties;
  fetchPriority?: "high" | "low" | "auto";
}) {
  if (!src) return null;
  const steps = STEPS.filter((w) => w < width).concat(width);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imageUrl(src, width)}
      srcSet={steps.map((w) => `${imageUrl(src, w)} ${w}w`).join(", ")}
      sizes={sizes}
      alt={alt}
      width={imgWidth}
      height={imgHeight}
      loading={loading}
      className={className}
      style={style}
      fetchPriority={fetchPriority}
    />
  );
}
