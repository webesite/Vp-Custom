/** Shown instantly while a page that isn't cached yet is being prepared. */
export default function Loading() {
  return (
    <div className="vp-skel" role="status" aria-label="Loading">
      <div className="vp-skel__head">
        <span className="vp-skel__line vp-skel__line--sm" />
        <span className="vp-skel__line vp-skel__line--lg" />
        <span className="vp-skel__line vp-skel__line--md" />
      </div>
      <div className="vp-skel__grid">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="vp-skel__card">
            <span className="vp-skel__img" />
            <span className="vp-skel__line vp-skel__line--sm" />
            <span className="vp-skel__line vp-skel__line--md" />
            <span className="vp-skel__line vp-skel__line--xs" />
          </div>
        ))}
      </div>
    </div>
  );
}
