import { ViewTransition, type ReactNode } from "react";

/**
 * Fades the old page out and slides the new one in on client navigations (<Link>, router.push).
 * Give it a `key` that changes per page (e.g. the handle) so two pages of the same kind still animate.
 * Browsers without the View Transitions API simply switch pages as before.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="vp-page-in" exit="vp-page-out" default="none">
      <div className="vp-page">{children}</div>
    </ViewTransition>
  );
}
