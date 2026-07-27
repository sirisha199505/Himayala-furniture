"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { useProductMedia } from "@/components/product/product-media";

export function FinishSelector({ colors = [] }) {
  const { currentSrc, setCurrentSrc } = useProductMedia();
  const [selected, setSelected] = React.useState(0);

  // Choosing a finish's photo from the thumbnail strip selects that swatch too,
  // so the two controls can't disagree about which colour you're looking at.
  // This only reacts to the photo changing — clicking a finish that has no
  // photo of its own still selects it, because nothing here fires.
  React.useEffect(() => {
    if (!currentSrc) return;
    const owner = colors.findIndex((c) => c?.image && c.image === currentSrc);
    if (owner >= 0) setSelected(owner);
  }, [currentSrc, colors]);

  if (!colors.length) return null;

  // Show the finish's own photo when the admin has set one.
  //
  // When it hasn't, the photo stays put. This used to jump the gallery to the
  // image at the same index as the swatch, on the assumption that gallery photo
  // N was a picture of finish N. That is almost never true — the gallery is
  // usually one colourway shot from several angles — so picking "Navy Blue"
  // swapped in another photo of the *pink* product, which reads as a bug even
  // though something visibly changed. Leaving the image alone is honest: the
  // swatch records the choice, and the picture only changes when there is a
  // real picture of that finish to show.
  function choose(i) {
    setSelected(i);
    const img = colors[i]?.image;
    // A finish with no photo of its own leaves the picture alone rather than
    // swapping in an unrelated one — see the note above.
    if (img) setCurrentSrc?.(img);
  }

  return (
    <div className="mt-6">
      <p className="mb-2 text-sm font-semibold text-charcoal">
        Available Finishes:{" "}
        <span className="font-normal text-warmbrown/80">
          {colors[selected]?.name}
        </span>
      </p>
      <div className="flex flex-wrap gap-2.5">
        {colors.map((c, i) => {
          const isSelected = i === selected;
          return (
            <button
              key={c.name}
              type="button"
              onClick={() => choose(i)}
              aria-pressed={isSelected}
              title={c.name}
              className={cn(
                "flex items-center gap-2 rounded-full border bg-surface py-1.5 pl-1.5 pr-3 text-sm transition-all",
                isSelected ?
                "border-brand ring-2 ring-brand/30" :
                "border-border hover:border-brand/50"
              )}>

              <span
                className="relative flex h-6 w-6 items-center justify-center rounded-full border border-black/10"
                style={{ backgroundColor: c.hex }}>

                {isSelected &&
                <Check
                  size={14}
                  strokeWidth={3}
                  className="text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.5)]" />
                }
              </span>
              <span className={cn(isSelected && "font-medium text-charcoal")}>
                {c.name}
              </span>
            </button>);

        })}
      </div>
    </div>);

}
