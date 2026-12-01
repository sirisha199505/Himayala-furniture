"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { HERO_SLIDES } from "@/data/hero-slides";

const EASE = [0.22, 1, 0.36, 1];
const INTERVAL = 5000;
// Banner height lives in the .hero-h class (globals.css): a shorter banner
// on phones, filling the screen below the header from tablets up.
const HEIGHT = "var(--hero-h)";
// The 16:9 photo is scaled to cover the banner (like object-cover) inside a
// box of the photo's own shape, and combo labels are placed on that same
// box — so they stay on the piece they name however the screen crops it.
const COVER_WIDTH = `max(100vw, calc(${HEIGHT} * 16 / 9))`;

const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 28 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.9, ease: EASE, delay }
});

export function HeroCarousel() {
  const reduce = useReducedMotion();
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const count = HERO_SLIDES.length;
  const go = (dir) => setIndex((i) => (i + dir + count) % count);

  React.useEffect(() => {
    if (paused || reduce) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % count), INTERVAL);
    return () => clearTimeout(t);
  }, [paused, reduce, index, count]);

  const slide = HERO_SLIDES[index];

  return (
    <section
      className="hero-h relative w-full overflow-hidden bg-charcoal"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured furniture">

      {/* Photo: cross-fades between slides with a slow zoom. */}
      <AnimatePresence mode="sync">
        <motion.div
          key={index}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 1.2, ease: "easeInOut" }}
          className="absolute inset-0">

          <div
            style={{ width: COVER_WIDTH }}
            className="absolute left-1/2 top-1/2 aspect-video -translate-x-1/2 -translate-y-1/2">

            <div className={`absolute inset-0 ${reduce ? "" : "animate-hero-zoom"}`}>
              <Image
                src={slide.image}
                alt={slide.type === "combo" ? `Complete ${slide.size} furniture set` : slide.eyebrow}
                fill
                priority={index === 0}
                quality={90}
                sizes="100vw"
                className="object-cover" />

              {slide.type === "combo" && <ComboLabels labels={slide.labels} />}
            </div>
          </div>
          {slide.type === "combo" ?
          <div className="absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-white/90 via-white/50 to-transparent" /> :
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(90deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.42) 45%, rgba(0,0,0,0.15) 100%)" }} />
          }
        </motion.div>
      </AnimatePresence>

      {/* Copy */}
      <AnimatePresence mode="wait">
        {slide.type === "combo" ?
        <ComboHeading key={index} slide={slide} /> :
        <CollectionHeading key={index} slide={slide} />}
      </AnimatePresence>

      <Arrow side="left" onClick={() => go(-1)} />
      <Arrow side="right" onClick={() => go(1)} />

      {/* Pagination */}
      <div className="absolute bottom-4 left-1/2 z-20 sm:bottom-6 flex -translate-x-1/2 items-center gap-3">
        {HERO_SLIDES.map((s, i) =>
        <button
          key={i}
          onClick={() => setIndex(i)}
          aria-label={`Show slide ${i + 1}`}
          aria-current={i === index}
          className="relative h-2.5 overflow-hidden rounded-full bg-white/40 shadow transition-all"
          style={{ width: i === index ? 44 : 10 }}>

            {i === index &&
          <motion.span
            key={`p-${index}-${paused}`}
            initial={{ scaleX: paused || reduce ? 1 : 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: paused || reduce ? 0 : INTERVAL / 1000, ease: "linear" }}
            style={{ originX: 0 }}
            className="absolute inset-0 bg-brand" />

          }
          </button>
        )}
      </div>
    </section>);

}

// Centred "COMPLETE 2 BHK SET" over a room photo.
function ComboHeading({ slide }) {
  return (
    <div className="absolute inset-x-0 top-[5%] z-10 flex flex-col items-center px-4 text-center">
      <motion.span
        {...rise(0)}
        className="rounded-full bg-gradient-to-r from-bronze to-walnut px-4 py-0.5 text-[10px] font-semibold uppercase tracking-[0.3em] text-white sm:px-6 sm:py-1 sm:text-base">
        Complete
      </motion.span>
      <motion.h2
        {...rise(0.15)}
        className="mt-2 font-display text-4xl font-extrabold uppercase leading-none text-charcoal sm:text-6xl lg:text-8xl">
        <span className="bg-gradient-to-b from-bronze to-walnut bg-clip-text text-transparent">{slide.size}</span> Set
      </motion.h2>
      <motion.p {...rise(0.3)} className="mt-1.5 text-sm font-medium text-charcoal/80 sm:text-xl">
        {slide.sub}
      </motion.p>
    </div>);

}

// Clickable labels just above the piece they name, popping in one by one.
// Hidden on phones, where they'd be too small to read or tap.
function ComboLabels({ labels }) {
  return labels.map((l, n) =>
  <Link
    key={`${l.text}-${l.x}`}
    href={l.href}
    className="group absolute z-10 hidden -translate-x-1/2 -translate-y-full sm:block"
    style={{ left: `${l.x}%`, top: `${l.y}%` }}>

      <span className="animate-label-pop flex flex-col items-center" style={{ animationDelay: `${700 + n * 180}ms` }}>
        <span className="whitespace-nowrap rounded-full bg-charcoal/85 px-3 py-1 text-xs font-medium text-white shadow transition-colors group-hover:bg-brand lg:text-sm">
          {l.text}
        </span>
        <span className="h-3 w-px bg-white" />
        <span className="h-2 w-2 rounded-full border-2 border-white bg-charcoal transition-colors group-hover:bg-brand" />
      </span>
    </Link>
  );
}

// Left-aligned editorial headline over a category photo.
function CollectionHeading({ slide }) {
  return (
    <div className="relative z-10 mx-auto flex h-full max-w-[88rem] flex-col justify-center px-4 sm:px-6 lg:px-10">
      <div className="w-full max-w-2xl">
        <motion.p
          {...rise(0)}
          className="mb-3 flex items-center gap-3 text-xs font-semibold sm:text-sm uppercase tracking-[0.28em] text-bronze">
          <span className="h-px w-10 bg-bronze" />
          {slide.eyebrow}
        </motion.p>
        <motion.h2
          {...rise(0.1)}
          className="font-editorial text-[34px] font-semibold uppercase leading-[1.02] tracking-tight text-white sm:text-[52px] lg:text-[72px] xl:text-[84px]">
          {slide.heading} <span className="text-brand">{slide.highlight}</span>
        </motion.h2>
        <motion.p
          {...rise(0.3)}
          className="mt-3 max-w-lg text-pretty text-base font-light leading-relaxed text-white/85 sm:mt-4 sm:text-xl">
          {slide.sub}
        </motion.p>
        <motion.div {...rise(0.5)} className="mt-5 flex flex-wrap gap-2.5 sm:mt-8 sm:gap-4">
          <Button asChild size="lg" className="h-11 px-5 text-sm sm:h-14 sm:px-8 sm:text-base">
            <Link href={slide.href}>
              {slide.cta} <ArrowRight size={18} />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-11 px-5 text-sm sm:h-14 sm:px-8 sm:text-base border-white/40 text-white hover:border-white hover:bg-white hover:text-charcoal sm:w-auto">
            <Link href="/products">Shop All</Link>
          </Button>
        </motion.div>
      </div>
    </div>);

}

function Arrow({ side, onClick }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      onClick={onClick}
      aria-label={side === "left" ? "Previous slide" : "Next slide"}
      className={`absolute top-1/2 z-20 hidden h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full border border-white/30 bg-black/20 text-white backdrop-blur transition-all hover:border-white hover:bg-brand sm:flex ${side === "left" ? "left-3 lg:left-6" : "right-3 lg:right-6"}`}>

      <Icon size={24} />
    </button>);

}
