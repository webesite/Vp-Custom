/** Icons shared by the theme's product cards (lucide paths, copied from the Liquid). */
export const HeartIcon = () => (
  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5" /></svg>
);
export const EyeIcon = () => (
  <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" /><circle cx="12" cy="12" r="3" /></svg>
);
export const CartIcon = ({ className = "w-4 h-4" }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="8" cy="21" r="1" /><circle cx="19" cy="21" r="1" /><path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" /></svg>
);

/** `image_tag` output for `image_url: width: 600` with the theme's `sizes`. */
export function CardImage({ url, alt, width, height, className }: { url: string; alt: string; width?: number; height?: number; className: string }) {
  const w = (n: number) => `${url}${url.includes("?") ? "&" : "?"}width=${n}`;
  const max = Math.min(600, width ?? 600);
  const steps = [352, 600].filter((n) => n <= max);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={w(600)}
      srcSet={steps.map((n) => `${w(n)} ${n}w`).join(", ")}
      width={max}
      height={width && height ? Math.round((max * height) / width) : undefined}
      alt={alt}
      loading="lazy"
      className={className}
      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
    />
  );
}
