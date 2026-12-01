"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { ProductCard } from "@/components/product/product-card";
import { cn } from "@/lib/utils";

export function BestSellerTabs({ tabs }) {
  const [active, setActive] = React.useState(tabs[0].category);
  const tab = tabs.find((t) => t.category === active) ?? tabs[0];

  return (
    <>
      <h2 className="text-center font-display text-2xl font-bold text-charcoal sm:text-3xl lg:text-[2.25rem]">
        Our Best Seller
      </h2>

      <div role="tablist" aria-label="Best seller categories" className="-mx-4 mt-5 flex gap-2.5 overflow-x-auto px-4 no-scrollbar sm:mx-0 sm:mt-6 sm:flex-wrap sm:justify-center sm:gap-3 sm:px-0">
        {tabs.map((t) =>
        <button
          key={t.category}
          role="tab"
          aria-selected={t.category === tab.category}
          onClick={() => setActive(t.category)}
          className={cn(
            "shrink-0 border px-4 py-2 text-xs font-semibold uppercase tracking-wide transition-colors sm:px-5 sm:py-2.5 sm:text-[13px]",
            t.category === tab.category ?
            "border-charcoal bg-charcoal text-white" :
            "border-charcoal/70 bg-surface text-charcoal hover:bg-charcoal hover:text-white"
          )}>

            {t.label}
          </button>
        )}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={tab.category}
          role="tabpanel"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:mt-8 sm:gap-x-5 sm:gap-y-8 md:grid-cols-3 lg:grid-cols-4">

          {tab.products.map((p) => <ProductCard key={p.slug} product={p} />)}
        </motion.div>
      </AnimatePresence>

      <div className="mt-8 text-center">
        <Link
          href={`/products?category=${tab.category}`}
          className="inline-flex items-center gap-2 border border-charcoal px-6 py-2.5 text-sm font-semibold text-charcoal transition-colors hover:bg-charcoal hover:text-white">

          View all {tab.label} <ArrowRight size={16} />
        </Link>
      </div>
    </>);

}
