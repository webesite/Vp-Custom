/** snippets/smoke-overlay.liquid */
export function SmokeOverlay({ opacity = 0.85, origin = 12 }: { opacity?: number; origin?: number }) {
  return (
    <div className="vape-smoke" style={{ ["--smoke-opacity" as string]: opacity, ["--ring-origin" as string]: `${origin}%` }} aria-hidden="true">
      <span className="vape-ring vape-ring--1"></span>
      <span className="vape-ring vape-ring--2"></span>
      <span className="vape-ring vape-ring--3"></span>
      <span className="vape-ring vape-ring--4"></span>
      <span className="vape-ring vape-ring--5"></span>
    </div>
  );
}
