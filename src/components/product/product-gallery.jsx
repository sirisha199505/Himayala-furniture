"use client";

import * as React from "react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { useProductMedia } from "@/components/product/product-media";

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
      fill
      priority={priority}
      sizes={sizes}
      className={className}
      style={style}
      onError={() => setFailed(true)} />);


}

export function ProductGallery({
  images,
  name,
  // Finish photos belong in the strip too. They're stored on the finish, not in
  // `images`, so without this the thumbnails showed only the default colourway
  // — selecting "navy blue" changed the main photo while the one thumbnail
  // underneath it still showed the pink chair.
  colors

}) {
  const { currentSrc, setCurrentSrc } = useProductMedia();
  const [zoom, setZoom] = React.useState(false);
  const [pos, setPos] = React.useState({ x: 50, y: 50 });

  const pics = React.useMemo(() => {
    const gallery = Array.isArray(images) ? images.filter(Boolean) : [];
    const finishes = (Array.isArray(colors) ? colors : []).
    map((c) => c?.image).
    filter(Boolean);
    // A finish photo that's already in the gallery shouldn't appear twice.
    return [...gallery, ...finishes.filter((src) => !gallery.includes(src))];
  }, [images, colors]);

  const current = currentSrc ?? pics[0];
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

  return (
    <div className="flex flex-col-reverse gap-4 sm:flex-row">
      {/* Thumbnails */}
      <div className="flex gap-3 sm:flex-col">
        {pics.map((src, i) =>
        <button
          key={i}
          onMouseEnter={() => selectThumb(src)}
          onClick={() => selectThumb(src)}
          aria-label={`View image ${i + 1}`}
          aria-current={src === current}
          className={cn(
            "relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 transition-all sm:h-20 sm:w-20",
            src === current ?
            "border-brand" :
            "border-transparent opacity-70 hover:opacity-100"
          )}>
          
            <SmartImage src={src} alt="" sizes="80px" className="object-cover" />
          </button>
        )}
      </div>

      {/* Main image */}
      <div
        className="relative aspect-square flex-1 cursor-zoom-in overflow-hidden rounded-3xl bg-beige"
        onMouseEnter={() => setZoom(true)}
        onMouseLeave={() => setZoom(false)}
        onMouseMove={onMove}>
        
        <SmartImage
          src={current}
          alt={name}
          priority
          sizes="(max-width: 1024px) 100vw, 50vw"
          className={cn(
            "object-cover transition-transform duration-200",
            zoom && "scale-[1.8]"
          )}
          style={zoom ? { transformOrigin: `${pos.x}% ${pos.y}%` } : undefined} />
        
        <span className="pointer-events-none absolute bottom-4 right-4 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-charcoal shadow-soft backdrop-blur">
          Hover to zoom
        </span>
      </div>
    </div>);

}
