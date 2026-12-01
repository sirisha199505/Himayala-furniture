"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { COMBO_SETS } from "@/data/hero-slides";

const EASE = [0.22, 1, 0.36, 1];
const INTERVAL = 4500;
const COMBOS = COMBO_SETS;
// A loop needs a room on each side of the centre one; with only two sets,
// cycle them twice so 1 BHK and 2 BHK alternate on both sides.
const SLIDES = COMBOS.length > 0 && COMBOS.length < 3 ? [...COMBOS, ...COMBOS] : COMBOS;

// Where a slide sits relative to the active one: 0 centre, -1 left, 1 right.
function offsetOf(i, active, n) {
  let d = (i - active + n) % n;
  if (d > n / 2) d -= n;
  return d;
}

// The 1 BHK / 2 BHK sets below the hero, on a light band so they read as
// a separate section from the dark hero banner as a centre-mode carousel: the
// active room is large in front, the neighbours peek out smaller behind it,
// and every few seconds the next room slides forward. Labels point at each
// piece in the front room and link to that kind of furniture.
export function ComboShowcase() {
  const reduce = useReducedMotion();
  const [active, setActive] = React.useState(0);
  const [paused, setPaused] = React.useState(false);
  const n = SLIDES.length;
  const go = React.useCallback((dir) => setActive((a) => (a + dir + n) % n), [n]);

  React.useEffect(() => {
    if (paused || reduce || n < 2) return;
    const t = setTimeout(() => go(1), INTERVAL);
    return () => clearTimeout(t);
  }, [active, paused, reduce, n, go]);

  if (n === 0) return null;

  return (
    <section
      className="overflow-hidden bg-gradient-to-b from-beige to-ivory py-6 sm:py-10"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Combo furniture sets">

      <div className="relative mx-auto aspect-video w-[86vw] max-w-[1180px] lg:w-[80vw]">
        {SLIDES.map((slide, i) => {
          const off = offsetOf(i, active, n);
          const front = off === 0;
          return (
            <motion.div
              key={i}
              initial={false}
              animate={{
                x: `${off * 96}%`,
                scale: front ? 1 : 0.86,
                opacity: Math.abs(off) > 1 ? 0 : front ? 1 : 0.55
              }}
              transition={{ duration: reduce || Math.abs(off) > 1 ? 0 : 0.8, ease: EASE }}
              style={{ zIndex: front ? 20 : 10 - Math.abs(off) }}
              drag={front && n > 1 ? "x" : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.2}
              onDragEnd={(_, info) => {
                if (info.offset.x < -60) go(1);else
                if (info.offset.x > 60) go(-1);
              }}
              onClick={() => !front && Math.abs(off) === 1 && go(off)}
              className={`absolute inset-0 overflow-hidden rounded-xl sm:rounded-2xl ${front ? "" : "cursor-pointer"}`}
              aria-hidden={!front}>

              <Image
                src={slide.image}
                alt={`Complete ${slide.size} furniture set`}
                fill
                sizes="(max-width: 1024px) 86vw, 1180px"
                quality={90}
                draggable={false}
                className="object-cover" />

              <div className="absolute inset-x-0 top-0 h-2/5 bg-gradient-to-b from-white/85 via-white/40 to-transparent" />
              {front && <Heading slide={slide} />}
              {front && slide.labels.map((l, k) => <Hotspot key={`${l.text}-${l.x}`} label={l} n={k} />)}
            </motion.div>);

        })}

        {n > 1 &&
        <>
            <Arrow side="left" onClick={() => go(-1)} />
            <Arrow side="right" onClick={() => go(1)} />
          </>
        }
      </div>
    </section>);

}

// "COMPLETE / 2 BHK SET" across the top of the front room.
function Heading({ slide }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[5%] flex flex-col items-center px-4 text-center">
      <span className="animate-rise rounded-full bg-gradient-to-r from-bronze to-walnut px-4 py-0.5 text-[10px] font-semibold uppercase tracking-[0.3em] text-white sm:px-6 sm:py-1 sm:text-sm">
        Complete
      </span>
      <h2 className="animate-rise mt-1 font-display text-3xl font-extrabold uppercase leading-none text-charcoal sm:mt-2 sm:text-5xl lg:text-6xl" style={{ animationDelay: "120ms" }}>
        <span className="bg-gradient-to-b from-bronze to-walnut bg-clip-text text-transparent">{slide.size}</span> Set
      </h2>
      <p className="animate-rise mt-1 text-xs font-medium text-charcoal/80 sm:text-base" style={{ animationDelay: "240ms" }}>
        {slide.sub}
      </p>
    </div>);

}

// A label above the piece it names, popping in one after another. On phones
// just the dot shows — the names would be too small to read there.
function Hotspot({ label, n }) {
  return (
    <Link
      href={label.href}
      aria-label={label.text}
      onClick={(e) => e.stopPropagation()}
      className="group absolute z-10 -translate-x-1/2 -translate-y-full"
      style={{ left: `${label.x}%`, top: `${label.y}%` }}>

      <span className="animate-label-pop flex flex-col items-center" style={{ animationDelay: `${450 + n * 150}ms` }}>
        <span className="hidden whitespace-nowrap rounded-full bg-charcoal/85 px-2.5 py-1 text-xs font-medium text-white shadow transition-colors group-hover:bg-brand sm:block lg:text-sm">
          {label.text}
        </span>
        <span className="hidden h-2.5 w-px bg-white sm:block" />
        <span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-charcoal transition-colors group-hover:bg-brand sm:h-2 sm:w-2" />
      </span>
    </Link>);

}

function Arrow({ side, onClick }) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;
  return (
    <button
      onClick={onClick}
      aria-label={side === "left" ? "Previous set" : "Next set"}
      className={`absolute top-1/2 z-30 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white text-charcoal shadow-elevated transition-colors hover:bg-brand hover:text-white sm:h-11 sm:w-11 ${side === "left" ? "-left-3 sm:-left-5" : "-right-3 sm:-right-5"}`}>

      <Icon size={20} />
    </button>);

}
