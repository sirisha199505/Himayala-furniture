"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Search, SlidersHorizontal, X, ChevronDown, Frown } from "lucide-react";
import { cn, formatPrice } from "@/lib/utils";
import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";
import { useCatalog } from "@/components/providers/catalog-provider";
import { CatalogueLink } from "@/components/product/catalogue-link";

const PAGE_SIZE = 8;

export function ProductsExplorer() {
  const { products, categories, allMaterials, allColors, priceRange } = useCatalog();
  const params = useSearchParams();
  const initialCategory = params.get("category");
  const initialMaterial = params.get("material");
  const initialQuery = params.get("q") ?? "";
  const paramsKey = params.toString();

  const [query, setQuery] = React.useState(initialQuery);
  // The input stays bound to `query` (instant), but filtering runs off this
  // deferred copy so fast typing while toggling filters doesn't block the UI.
  const deferredQuery = React.useDeferredValue(query);
  const [cats, setCats] = React.useState(
    initialCategory ? [initialCategory] : []
  );
  const [mats, setMats] = React.useState(initialMaterial ? [initialMaterial] : []);
  const [colors, setColors] = React.useState([]);
  const [maxPrice, setMaxPrice] = React.useState(priceRange.max);
  // Keep the price cap pinned to the live max until the shopper drags it, so a
  // late-loading catalogue with pricier items doesn't silently hide them.
  const priceTouched = React.useRef(false);
  React.useEffect(() => {
    if (!priceTouched.current) setMaxPrice(priceRange.max);
  }, [priceRange.max]);
  const [sort, setSort] = React.useState("featured");
  const [visible, setVisible] = React.useState(PAGE_SIZE);
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  // True when starting a search auto-cleared the filters, so we can say so.
  const [clearedForSearch, setClearedForSearch] = React.useState(false);

  // Real per-category counts from the live catalogue — the stored `count` field
  // is a hand-entered value that drifts out of sync, so we never trust it here.
  const categoryCounts = React.useMemo(() => {
    const m = {};
    for (const p of products) m[p.category] = (m[p.category] || 0) + 1;
    return m;
  }, [products]);

  // Map a category slug -> its display name so searching a category term
  // (e.g. "chairs") matches products in that category, not just products whose
  // name/description happen to contain the word.
  const catNameBySlug = React.useMemo(() => {
    const m = {};
    for (const c of categories) m[c.slug] = c.name;
    return m;
  }, [categories]);

  // Re-sync every filter with the URL whenever it changes. Navigating to
  // /products (e.g. "View all products") clears the query string, which resets
  // all filters and dropdowns back to their defaults.
  React.useEffect(() => {
    setQuery(initialQuery);
    setCats(initialCategory ? [initialCategory] : []);
    setMats(initialMaterial ? [initialMaterial] : []);
    setColors([]);
    priceTouched.current = false;
    setMaxPrice(priceRange.max);
    setSort("featured");
    setDrawerOpen(false);
    setVisible(PAGE_SIZE);
    setClearedForSearch(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey]);

  const toggle =
  (setter) =>
  (val) =>
  setter((s) =>
  s.includes(val) ? s.filter((x) => x !== val) : [...s, val]
  );

  const filtered = React.useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    let list = products.filter((p) => {
      if (q) {
        // Search across name, descriptions, category (slug + display name),
        // materials and badges — so "chairs" finds products in the Chairs
        // category even when the word isn't in the product name.
        const haystack = [
        p.name,
        p.shortDescription,
        p.description,
        p.category,
        catNameBySlug[p.category],
        ...(Array.isArray(p.materials) ? p.materials : []),
        ...(Array.isArray(p.badges) ? p.badges : [])].
        join(" ").toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      if (cats.length && !cats.includes(p.category)) return false;
      if (mats.length && !p.materials.some((m) => mats.includes(m))) return false;
      if (colors.length && !p.colors.some((c) => colors.includes(c.name)))
      return false;
      if (p.price > maxPrice && p.price !== 0) return false;
      return true;
    });
    switch (sort) {
      case "price-asc":
        list = [...list].sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        list = [...list].sort((a, b) => b.price - a.price);
        break;
      case "rating":
        list = [...list].sort((a, b) => b.rating - a.rating);
        break;
      case "newest":
        list = [...list].sort((a, b) => Number(b.isNew) - Number(a.isNew));
        break;
      default:
        list = [...list].sort(
          (a, b) => Number(b.bestSeller) - Number(a.bestSeller)
        );
    }
    return list;
    // `products` and `priceRange.max` MUST be here — otherwise the list stays
    // frozen on the static seed and never reflects the live catalogue once it
    // loads (the "search/filter shows wrong results" glitch).
  }, [deferredQuery, cats, mats, colors, maxPrice, sort, products, priceRange.max, catNameBySlug]);

  // A changed filter or sort shows the first page again, from the top of
  // the results (only when the shopper has scrolled past it). Typing in the
  // search box doesn't jump the page.
  const resultsRef = React.useRef(null);
  const filtersReady = React.useRef(false);
  React.useEffect(() => setVisible(PAGE_SIZE), [deferredQuery, cats, mats, colors, maxPrice, sort]);
  React.useEffect(() => {
    if (!filtersReady.current) {
      filtersReady.current = true;
      return;
    }
    const top = resultsRef.current?.getBoundingClientRect().top;
    if (top !== undefined && top < 0) {
      window.scrollTo({ top: window.scrollY + top - 96, behavior: "smooth" });
    }
  }, [cats, mats, colors, maxPrice, sort]);

  const activeCount =
  cats.length + mats.length + colors.length + (
  maxPrice < priceRange.max ? 1 : 0);

  // Clears the narrowing filters but leaves the search box alone.
  const clearFilters = React.useCallback(() => {
    setCats([]);
    setMats([]);
    setColors([]);
    priceTouched.current = false;
    setMaxPrice(priceRange.max);
  }, [priceRange.max]);

  const clearAll = () => {
    clearFilters();
    setQuery("");
    setClearedForSearch(false);
  };

  // A shopper who arrives from the mega menu on /products?category=sofas and
  // then searches "dining table" would get zero results, with the culprit
  // filter invisible on mobile (it lives inside the Filters drawer). So the
  // moment a NEW search starts, drop the filters that would silently narrow it
  // — and say so, instead of showing a bewildering empty state. Filters applied
  // *after* the search still refine it as usual.
  function onQueryChange(next) {
    const startingNewSearch = query.trim() === "" && next.trim() !== "";
    setQuery(next);
    if (startingNewSearch && activeCount > 0) {
      clearFilters();
      setClearedForSearch(true);
    } else if (next.trim() === "") {
      setClearedForSearch(false);
    }
  }

  // Every applied filter, as a removable chip — so the state is never hidden
  // behind a drawer or an unscrolled sidebar.
  const activeChips = [
  ...cats.map((slug) => ({
    key: `cat:${slug}`,
    label: catNameBySlug[slug] ?? slug,
    remove: () => toggle(setCats)(slug)
  })),
  ...mats.map((m) => ({
    key: `mat:${m}`,
    label: m,
    remove: () => toggle(setMats)(m)
  })),
  ...colors.map((c) => ({
    key: `color:${c}`,
    label: c,
    remove: () => toggle(setColors)(c)
  })),
  ...(maxPrice < priceRange.max ?
  [{
    key: "price",
    label: `Up to ${formatPrice(maxPrice)}`,
    remove: () => {priceTouched.current = false;setMaxPrice(priceRange.max);}
  }] :
  [])];

  const Filters =
  <div className="space-y-7">
      {/* One category at a time: choosing one replaces the last. */}
      <FilterGroup title="Category">
        <CheckRow
        radio
        name="category"
        label="All categories"
        count={products.length}
        checked={cats.length === 0}
        onChange={() => setCats([])} />
        {categories.
      filter((c) => (categoryCounts[c.slug] ?? 0) > 0).
      map((c) =>
      <CheckRow
        key={c.slug}
        radio
        name="category"
        label={c.name}
        count={categoryCounts[c.slug] ?? 0}
        checked={cats[0] === c.slug}
        onChange={() => setCats([c.slug])} />

      )}
      </FilterGroup>

      <FilterGroup title="Price">
        <input
        type="range"
        min={0}
        max={priceRange.max}
        step={1000}
        value={maxPrice}
        onChange={(e) => {priceTouched.current = true;setMaxPrice(Number(e.target.value));}}
        className="w-full accent-brand"
        aria-label="Maximum price" />
      
        <div className="mt-2 flex justify-between text-sm text-warmbrown">
          <span>{formatPrice(0)}</span>
          <span className="font-semibold text-charcoal">
            Up to {formatPrice(maxPrice)}
          </span>
        </div>
      </FilterGroup>

      <FilterGroup
        title="Material"
        collapsible
        defaultOpen={false}
        selectedCount={mats.length}>

        {allMaterials.map((m) =>
      <CheckRow
        key={m}
        label={m}
        checked={mats.includes(m)}
        onChange={() => toggle(setMats)(m)} />

      )}
      </FilterGroup>

      <FilterGroup title="Colour">
        <div className="flex flex-wrap gap-2.5 pt-1">
          {allColors.map((c) =>
        <button
          key={c.name}
          title={c.name}
          aria-label={c.name}
          onClick={() => toggle(setColors)(c.name)}
          className={cn(
            "h-8 w-8 rounded-full border-2 transition-all",
            colors.includes(c.name) ?
            "border-brand ring-2 ring-brand/30" :
            "border-border hover:scale-110"
          )}
          style={{ backgroundColor: c.hex }} />

        )}
        </div>
      </FilterGroup>
    </div>;

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
      {/* Sidebar (tablet + desktop) */}
      <aside className="hidden md:col-span-4 md:block lg:col-span-3">
        <div className="sticky top-24 rounded-2xl border border-border bg-surface p-5">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-display text-lg font-semibold">Filters</h2>
            {activeCount > 0 &&
            <button
              onClick={clearFilters}
              className="text-sm font-medium text-brand hover:underline">
              
                Clear ({activeCount})
              </button>
            }
          </div>
          {Filters}
        </div>
      </aside>

      {/* Main */}
      <div ref={resultsRef} className="md:col-span-8 lg:col-span-9">
        {/* Toolbar */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              size={18}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            
            <input
              value={query}
              onChange={(e) => onQueryChange(e.target.value)}
              placeholder="Search furniture…"
              className="w-full rounded-full border border-border bg-surface py-3 pl-11 pr-11 text-sm outline-none transition-colors focus:border-brand" />

            {query &&
            <button
              type="button"
              onClick={() => onQueryChange("")}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-beige hover:text-charcoal">

                <X size={16} />
              </button>
            }
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setDrawerOpen(true)}
              className="flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-3 text-sm font-medium md:hidden">
              
              <SlidersHorizontal size={16} /> Filters
              {activeCount > 0 &&
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand text-xs text-white">
                  {activeCount}
                </span>
              }
            </button>
            <div className="relative">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="appearance-none rounded-full border border-border bg-surface py-3 pl-4 pr-10 text-sm font-medium outline-none focus:border-brand"
                aria-label="Sort products">
                
                <option value="featured">Featured</option>
                <option value="newest">Newest</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="rating">Top Rated</option>
              </select>
              <ChevronDown
                size={16}
                className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-muted" />
              
            </div>
          </div>
        </div>

        {/* Category intro — surfaces the description set in admin when the
            shopper is viewing a single category. */}
        {cats.length === 1 && (() => {
          const cat = categories.find((c) => c.slug === cats[0]);
          if (!cat?.description) return null;
          return (
            <div className="mb-6 rounded-2xl border border-border bg-beige/40 p-5">
              <h2 className="font-display text-xl font-semibold text-charcoal">
                {cat.name}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-warmbrown/80">
                {cat.description}
              </p>
            </div>);

        })()}

        {cats.includes("chairs") && <CatalogueLink className="mb-6" />}

        {/* Active filters, always visible at every breakpoint — on mobile the
            sidebar is hidden in a drawer, which is how a stray category filter
            used to turn a search into a baffling "0 products". */}
        {activeChips.length > 0 &&
        <div className="mb-5 flex flex-wrap items-center gap-2">
            <span className="text-sm text-muted">Filtered by:</span>
            {activeChips.map((chip) =>
          <button
            key={chip.key}
            type="button"
            onClick={chip.remove}
            aria-label={`Remove filter ${chip.label}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand/5 px-3 py-1 text-sm font-medium text-brand transition-colors hover:bg-brand/10">

                {chip.label}
                <X size={13} />
              </button>
          )}
            <button
            type="button"
            onClick={clearFilters}
            className="text-sm font-medium text-muted underline hover:text-charcoal">

              Clear filters
            </button>
          </div>
        }

        {clearedForSearch &&
        <p className="mb-5 rounded-xl border border-border bg-beige/40 px-4 py-2.5 text-sm text-warmbrown">
            Filters were cleared so your search covers the whole catalogue.
          </p>
        }

        <p className="mb-5 text-sm text-muted">
          Showing{" "}
          <span className="font-semibold text-charcoal">
            {Math.min(visible, filtered.length)}
          </span>{" "}
          of {filtered.length} products
        </p>

        {filtered.length === 0 ?
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-20 text-center">
            <Frown size={40} className="text-muted" />
            <p className="mt-4 font-display text-xl font-semibold">
              {query.trim() ?
            `No products match “${query.trim()}”` :
            "No products match your filters"}
            </p>
            {/* Name the culprit rather than leaving the shopper to guess. */}
            {activeCount > 0 &&
            <p className="mt-1.5 text-sm text-muted">
                {activeCount} filter{activeCount > 1 ? "s" : ""} still applied.
              </p>
            }
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              {query.trim() && activeCount > 0 &&
            <Button onClick={clearFilters}>Search all products</Button>
            }
              <Button onClick={clearAll} variant="outline">
                Clear {query.trim() && activeCount > 0 ? "everything" : "all filters"}
              </Button>
            </div>
          </div> :

        <>
            <div className="grid grid-cols-2 gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8 lg:grid-cols-3 2xl:grid-cols-4">
              {filtered.slice(0, visible).map((p) =>
            <ProductCard key={p.slug} product={p} />
            )}
            </div>
            {visible < filtered.length &&
          <div className="mt-8 text-center">
                <Button
              size="lg"
              variant="outline"
              onClick={() => setVisible((v) => v + PAGE_SIZE)}>
              
                  Load More
                </Button>
              </div>
          }
          </>
        }
      </div>

      {/* Mobile filter drawer */}
      <AnimatePresence>
        {drawerOpen &&
        <>
            <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setDrawerOpen(false)}
            className="fixed inset-0 z-[80] bg-charcoal/60 md:hidden" />
          
            <motion.div
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "tween", ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-0 z-[90] max-h-[85vh] overflow-y-auto rounded-t-3xl bg-surface p-6 md:hidden">
            
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold">Filters</h2>
                <button
                onClick={() => setDrawerOpen(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full bg-beige"
                aria-label="Close filters">
                
                  <X size={18} />
                </button>
              </div>
              {Filters}
              <div className="mt-6 flex gap-3">
                <Button variant="outline" className="flex-1" onClick={clearFilters}>
                  Clear
                </Button>
                <Button className="flex-1" onClick={() => setDrawerOpen(false)}>
                  Show {filtered.length} results
                </Button>
              </div>
            </motion.div>
          </>
        }
      </AnimatePresence>
    </div>);

}

function FilterGroup({
  title,
  children,
  // Long lists (Material runs to 20+ entries) collapse behind their heading so
  // the filters below them stay reachable without a long scroll.
  collapsible = false,
  defaultOpen = true,
  selectedCount = 0

}) {
  const [open, setOpen] = React.useState(defaultOpen);

  if (!collapsible) {
    return (
      <div>
        <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-charcoal">
          {title}
        </h3>
        <div className="space-y-1">{children}</div>
      </div>);

  }

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 text-left">

        <span className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-charcoal">
          {title}
          {/* Keeps active choices visible while the group is shut. */}
          {selectedCount > 0 &&
          <span className="rounded-full bg-brand px-1.5 py-0.5 text-[0.65rem] font-bold leading-none text-white">
              {selectedCount}
            </span>
          }
        </span>
        <ChevronDown
          size={16}
          className={cn(
            "shrink-0 text-muted transition-transform duration-200",
            open && "rotate-180"
          )} />

      </button>
      {open &&
      // Capped height: even opened, a 25-item list shouldn't push Colour off
      // the screen.
      <div className="mt-3 max-h-64 space-y-1 overflow-y-auto pr-1">{children}</div>
      }
    </div>);

}

// A filter option. `radio` draws a round single-choice button (Category);
// otherwise it's a checkbox that can be combined with others.
function CheckRow({
  label,
  count,
  checked,
  onChange,
  radio = false,
  name

}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 py-1 text-sm text-warmbrown hover:text-charcoal">
      <span
        className={cn(
          "flex h-4.5 w-4.5 items-center justify-center border transition-colors",
          radio ? "rounded-full" : "rounded",
          checked ? radio ? "border-brand bg-surface" : "border-brand bg-brand text-white" : "border-border bg-surface"
        )}
        style={{ height: 18, width: 18 }}>

        {checked && radio && <span className="h-2.5 w-2.5 rounded-full bg-brand" />}
        {checked && !radio &&
        <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
            <path
            d="M2 6l3 3 5-6"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round" />
          
          </svg>
        }
      </span>
      <input
        type={radio ? "radio" : "checkbox"}
        name={name}
        checked={checked}
        onChange={onChange}
        className="sr-only" />
      
      <span className="flex-1">{label}</span>
      {count !== undefined && count > 0 &&
      <span className="text-xs text-muted">{count}</span>
      }
    </label>);

}
