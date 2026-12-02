"use client";

import * as React from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Expand } from "lucide-react";
import { cn } from "@/lib/utils";
import { useProductMedia } from "@/components/product/product-media";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

// Renders through Next's optimizer (fast, responsive) but falls back to a plain
// browser-loaded <img> if optimization fails — e.g. a pasted image URL that is
// hotlink/auth-protected and answers the server-side optimizer with a 401/403.
// Without this, one bad image URL turns the whole detail page into an error.
function SmartImage({ src, alt, className, sizes, priority, style }) {
  const [failed, setFailed] = React.useState(false);
  // Reset when the source changes so a good image isn't stuck on a stale error.
  React.useEffect(() => {setFailed(false);}, [src]);

  if (failed) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={src}
        alt={alt}
        className={cn("absolute inset-0 h-full w-full", className)}
        style={style} />);


  }

  return (
    <Image
      src={src}
      alt={alt}
      quality={90}
      fill
      priority={priority}
      sizes={sizes}
      className={className}
      style={style}
      onError={() => setFailed(true)} />);


}

export function ProductGallery({
  images,
  name

}) {
  const { currentSrc, setCurrentSrc } = useProductMedia();
  const [zoom, setZoom] = React.useState(false);
  const [full, setFull] = React.useState(false);
  const [pos, setPos] = React.useState({ x: 50, y: 50 });

  const gallery = Array.isArray(images) ? images.filter(Boolean) : [];
  const current = currentSrc ?? gallery[0];

  // While a finish's own photo is on screen it stands in for the cover
  // thumbnail, so the strip shows the colour you're actually looking at.
  //
  // It replaces the cover rather than being appended: finish photos aren't
  // extra angles of the product, they're the same product in another colour,
  // and the swatches below already list them by name. Any other gallery images
  // (different angles) stay put.
  const showingFinish = !!current && !gallery.includes(current);
  const pics = showingFinish ? [current, ...gallery.slice(1)] : gallery;

  const selectThumb = (src) => setCurrentSrc?.(src);

  const onMove = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    setPos({
      x: (e.clientX - r.left) / r.width * 100,
      y: (e.clientY - r.top) / r.height * 100
    });
  };

  // Product with no images yet — show a graceful placeholder instead of
  // crashing on <Image src={undefined}>.
  if (pics.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-3xl bg-gradient-to-br from-beige to-brand-50 p-6 text-center">
        <span className="font-display text-lg font-semibold text-warmbrown/70">
          {name}
        </span>
      </div>);

  }

  const index = Math.max(0, pics.indexOf(current));
  const step = (dir) => selectThumb(pics[(index + dir + pics.length) % pics.length]);

  // Amazon-style: the whole product on white (never cropped), thumbnails in a
  // column beside it (a row underneath on phones), and a full-view viewer to
  // flip through every photo. The main photo is capped to the screen height
  // (minus the sticky header) so the whole gallery fits without scrolling.
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      {pics.length > 1 &&
      <div className="flex shrink-0 justify-center gap-2 overflow-x-auto p-0.5 sm:max-h-[calc(100dvh-10rem)] sm:flex-col sm:justify-start sm:overflow-y-auto sm:overflow-x-visible">
          {pics.map((src, i) =>
        <button
          key={i}
          onMouseEnter={() => selectThumb(src)}
          onClick={() => selectThumb(src)}
          aria-label={`View image ${i + 1}`}
          aria-current={src === current}
          className={cn(
            "relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition-all lg:h-20 lg:w-20",
            src === current ? "border-brand" : "border-border opacity-70 hover:opacity-100"
          )}>

              <SmartImage src={src} alt="" sizes="80px" className="object-contain" />
            </button>
        )}
        </div>
      }

      <div className="min-w-0 flex-1">
      <div
        className="relative aspect-square max-h-[calc(100dvh-10rem)] w-full cursor-zoom-in overflow-hidden rounded-3xl border border-border bg-white"
        onMouseEnter={() => setZoom(true)}
        onMouseLeave={() => setZoom(false)}
        onMouseMove={onMove}
        onClick={() => setFull(true)}>

        <SmartImage
          src={current}
          alt={name}
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className={cn("object-contain transition-transform duration-200", zoom && "scale-[1.8]")}
          style={zoom ? { transformOrigin: `${pos.x}% ${pos.y}%` } : undefined} />

        {pics.length > 1 &&
        <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-charcoal/75 px-2.5 py-1 text-xs font-medium text-white">
            {index + 1} / {pics.length}
          </span>
        }
      </div>

      <button
        type="button"
        onClick={() => setFull(true)}
        className="mx-auto mt-3 flex items-center gap-1.5 text-sm font-medium text-brand hover:underline">

        <Expand size={15} /> Click to see full view
      </button>
      </div>

      <Dialog open={full} onOpenChange={setFull}>
        <DialogContent
          className="w-[96vw] max-w-6xl p-3 sm:p-5"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") step(1);
            if (e.key === "ArrowLeft") step(-1);
          }}>

          <DialogTitle className="sr-only">{name}: photo {index + 1} of {pics.length}</DialogTitle>
          <div className="relative h-[75dvh] w-full bg-white">
            <SmartImage src={current} alt={name} sizes="96vw" className="object-contain" />
            {pics.length > 1 &&
            <>
                <ViewerArrow side="left" onClick={() => step(-1)} />
                <ViewerArrow side="right" onClick={() => step(1)} />
              </>
            }
          </div>
          {pics.length > 1 &&
          <div className="mt-3 flex flex-wrap justify-center gap-2">
              {pics.map((src, i) =>
            <button
              key={i}
              onClick={() => selectThumb(src)}
              aria-label={`Show image ${i + 1}`}
              className={cn(
                "relative h-14 w-14 overflow-hidden rounded-lg border-2 bg-white",
                src === current ? "border-brand" : "border-border opacity-70 hover:opacity-100"
              )}>

                  <SmartImage src={src} alt="" sizes="56px" className="object-contain" />
                </button>
            )}
            </div>
          }
        </DialogContent>
      </Dialog>
    </div>);

}

function ViewerArrow({ side, onClick }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === "left" ? "Previous photo" : "Next photo"}
      className={cn(
        "absolute top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-charcoal/70 text-white hover:bg-brand",
        side === "left" ? "left-2" : "right-2"
      )}>

      <Icon size={22} />
    </button>);

}
