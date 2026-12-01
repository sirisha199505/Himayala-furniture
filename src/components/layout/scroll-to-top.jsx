"use client";

import * as React from "react";
import { usePathname, useSearchParams } from "next/navigation";

// Every navigation — a link, a menu item, a button that changes page or
// just its ?query (e.g. /products?category=beds from the menu) — starts at
// the top of the page. Back/forward are left alone so the browser can put
// the shopper back where they were.
function ScrollToTopInner() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const fromHistory = React.useRef(false);
  const first = React.useRef(true);

  React.useEffect(() => {
    const onPop = () => {
      fromHistory.current = true;
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  React.useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (fromHistory.current) {
      fromHistory.current = false;
      return;
    }
    if (window.location.hash) return; // in-page anchors keep their target
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname, search]);

  return null;
}

export function ScrollToTop() {
  return (
    <React.Suspense fallback={null}>
      <ScrollToTopInner />
    </React.Suspense>);

}
