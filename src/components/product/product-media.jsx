"use client";

import * as React from "react";

// Shares the currently displayed product photo between the gallery and the
// finish selector, which live in different columns of the product layout.
//
// One piece of state — the src on screen — rather than an index plus an
// override. With two, the thumbnail strip tracked the index while the main
// image tracked the override, so selecting a finish changed the big picture and
// left the thumbnail showing the previous colour.
const ProductMediaContext = React.createContext(null);

export function ProductMediaProvider({ children }) {
  // null = "whatever the gallery considers its first image".
  const [currentSrc, setCurrentSrc] = React.useState(null);
  const value = React.useMemo(
    () => ({ currentSrc, setCurrentSrc }),
    [currentSrc]
  );
  return (
    <ProductMediaContext.Provider value={value}>
      {children}
    </ProductMediaContext.Provider>);

}

// Falls back to standalone local state when used outside a provider so the
// gallery still works on its own.
export function useProductMedia() {
  const ctx = React.useContext(ProductMediaContext);
  const [localSrc, setLocalSrc] = React.useState(null);
  if (ctx) return ctx;
  return { currentSrc: localSrc, setCurrentSrc: setLocalSrc };
}
