"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  Menu,
  X,
  Heart,
  GitCompareArrows,
  ShoppingBag,
  Phone,
  ChevronDown } from
"lucide-react";
import { cn } from "@/lib/utils";
import { MAIN_NAV, countFor } from "@/lib/site";
import { DEFAULT_STORE_CONFIG, telLink } from "@/lib/store-config";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { useWishlist, useCompare } from "@/store/wishlist";
import { useCart, cartCount } from "@/store/cart";
import { AccountMenu } from "@/components/account/account-menu";
import { useCatalog } from "@/components/providers/catalog-provider";
import { useMounted } from "@/lib/use-mounted";

// The menu with every link that has no products behind it dropped, so a
// shopper never lands on an empty page. Recomputed when the live catalogue
// arrives.
function useMenu() {
  const { products } = useCatalog();
  return React.useMemo(() =>
  MAIN_NAV.
  filter((item) => countFor(products, item.href) > 0).
  map((item) => ({
    ...item,
    children: (item.children ?? []).filter((c) => countFor(products, c.href) > 0)
  })),
  [products]);
}

export function Header({ config = DEFAULT_STORE_CONFIG }) {
  const [scrolled, setScrolled] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const pathname = usePathname();
  const mounted = useMounted();
  const wishCount = useWishlist((s) => s.items.length);
  const compareCount = useCompare((s) => s.items.length);
  const cartQty = useCart(cartCount);
  const menu = useMenu();

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  React.useEffect(() => setMobileOpen(false), [pathname]);

  // Admin pages use their own chrome
  if (pathname?.startsWith("/admin")) return null;

  return (
    <>
      {/* Announcement bar */}
      <div className="bg-brand-dark text-white">
        <div className="mx-auto flex max-w-[88rem] items-center justify-between gap-3 px-4 py-1.5 text-xs sm:px-6 lg:px-10">
          <p className="font-medium tracking-wide">
            <span className="sm:hidden">✦ High Quality · Best Price</span><span className="hidden sm:inline">✦ High Quality · BEST PRICE · No Compromise</span>
          </p>
          <div className="hidden items-center gap-4 sm:flex">
            <a
              href={telLink(config)}
              className="flex items-center gap-1.5 transition-colors hover:text-charcoal">

              <Phone size={13} /> {config.phoneDisplay}
            </a>
            <Link
              href="/account"
              className="transition-colors hover:text-charcoal">

              Track Order
            </Link>
          </div>
        </div>
      </div>

      <header
        className={cn(
          "sticky top-0 z-50 border-b bg-surface transition-shadow duration-300",
          scrolled ? "border-border/80 shadow-soft" : "border-transparent"
        )}>

        <div className="mx-auto flex max-w-[88rem] items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-10">
          <Logo />

          {/* Desktop nav: each item opens its sub-types on hover / focus. */}
          <nav className="-my-3 hidden items-stretch self-stretch xl:flex" aria-label="Primary">
            {menu.map((item) => <NavItem key={item.label} item={item} />)}
          </nav>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
            <IconLink href="/wishlist" label="Wishlist" count={mounted ? wishCount : 0} className="hidden sm:flex">
              <Heart size={19} />
            </IconLink>
            <IconLink href="/compare" label="Compare" count={mounted ? compareCount : 0} className="hidden sm:flex">
              <GitCompareArrows size={19} />
            </IconLink>
            <IconLink href="/cart" label="Cart" count={mounted ? cartQty : 0}>
              <ShoppingBag size={19} />
            </IconLink>
            <AccountMenu />
            <button
              className="ml-0.5 flex h-10 w-10 items-center justify-center rounded-full text-charcoal hover:bg-beige xl:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu">
              
              <Menu size={22} />
            </button>
          </div>
        </div>

      </header>

      {/* Mobile drawer */}
      <MobileDrawer open={mobileOpen} onClose={() => setMobileOpen(false)} menu={menu} config={config} wishCount={mounted ? wishCount : 0} compareCount={mounted ? compareCount : 0} />
    </>);

}

// Opens on hover or keyboard focus; closes on mouse-leave, a click/tap
// anywhere outside it, Esc, choosing an item, or moving to another page.
function NavItem({ item }) {
  const hasChildren = item.children.length > 0;
  const [open, setOpen] = React.useState(false);
  const ref = React.useRef(null);
  const pathname = usePathname();

  React.useEffect(() => setOpen(false), [pathname]);

  React.useEffect(() => {
    if (!open) return;
    const close = () => {
      setOpen(false);
      if (ref.current?.contains(document.activeElement)) document.activeElement.blur();
    };
    const onPointerDown = (e) => { if (!ref.current?.contains(e.target)) close(); };
    const onKeyDown = (e) => { if (e.key === "Escape") close(); };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div
      ref={ref}
      className="relative flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
      onFocus={() => setOpen(true)}
      onBlur={(e) => { if (!ref.current?.contains(e.relatedTarget)) setOpen(false); }}>
      <Link
        href={item.href}
        aria-expanded={hasChildren ? open : undefined}
        className={cn(
          "relative flex items-center gap-1 px-2.5 py-5 text-[15px] font-medium transition-colors 2xl:px-3.5",
          open ? "text-brand" : "text-charcoal hover:text-brand"
        )}>

        {item.label}
        <span className={cn(
          "absolute inset-x-2.5 bottom-0 h-0.5 origin-left bg-brand transition-transform duration-300 2xl:inset-x-3.5",
          open ? "scale-x-100" : "scale-x-0"
        )} />
      </Link>

      {hasChildren &&
      <div className={cn(
        "absolute left-0 top-full z-50 min-w-[14rem] transition-all duration-200",
        open ? "visible translate-y-0 opacity-100" : "invisible translate-y-2 opacity-0"
      )}>
          <ul className="rounded-b-lg border-t border-border bg-surface py-3 shadow-elevated">
            {item.children.map((c) =>
          <li key={c.href}>
                <Link
              onClick={() => setOpen(false)}
              href={c.href}
              className="block px-5 py-2 text-sm text-charcoal transition-colors hover:bg-beige/60 hover:text-brand">

                  {c.label}
                </Link>
              </li>
          )}
          </ul>
        </div>
      }
    </div>);

}

function IconLink({
  href,
  label,
  count,
  className,
  children

}) {
  return (
    <Link
      href={href}
      aria-label={`${label}${count ? ` (${count})` : ""}`}
      className={cn("relative flex h-10 w-10 items-center justify-center rounded-full text-charcoal transition-colors hover:bg-beige hover:text-brand", className)}>
      
      {children}
      {count > 0 &&
      <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[0.6rem] font-bold text-white">
          {count}
        </span>
      }
    </Link>);

}

function MobileDrawer({ open, onClose, menu, config = DEFAULT_STORE_CONFIG, wishCount = 0, compareCount = 0 }) {
  const [expanded, setExpanded] = React.useState(null);
  return (
    <AnimatePresence>
      {open &&
      <>
          <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[60] bg-charcoal/60 backdrop-blur-sm xl:hidden" />

          <motion.aside
          initial={{ x: "100%" }}
          animate={{ x: 0 }}
          exit={{ x: "100%" }}
          transition={{ type: "tween", ease: [0.22, 1, 0.36, 1], duration: 0.32 }}
          className="fixed right-0 top-0 z-[70] flex h-full w-[86%] max-w-sm flex-col bg-surface shadow-elevated xl:hidden">

            <div className="flex items-center justify-between border-b border-border px-4 py-4">
              <Logo />
              <button
              onClick={onClose}
              aria-label="Close menu"
              className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-beige">

                <X size={22} />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-3">
              {menu.map((item) =>
            <div key={item.label}>
                  <div className="flex items-center">
                    <Link
                  href={item.href}
                  onClick={onClose}
                  className="flex-1 rounded-xl px-4 py-3 text-base font-semibold text-charcoal hover:bg-beige hover:text-brand">

                      {item.label}
                    </Link>
                    {item.children.length > 0 &&
                <button
                  onClick={() => setExpanded((v) => v === item.label ? null : item.label)}
                  aria-label={`Show ${item.label} types`}
                  aria-expanded={expanded === item.label}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-charcoal hover:bg-beige">

                        <ChevronDown size={18} className={cn("transition-transform", expanded === item.label && "rotate-180")} />
                      </button>
                }
                  </div>
                  <AnimatePresence>
                    {expanded === item.label &&
                <motion.ul
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="overflow-hidden pl-4">

                        {item.children.map((c) =>
                  <li key={c.href}>
                            <Link
                      href={c.href}
                      onClick={onClose}
                      className="block rounded-lg px-4 py-2 text-sm text-warmbrown hover:bg-beige hover:text-brand">

                              {c.label}
                            </Link>
                          </li>
                  )}
                      </motion.ul>
                }
                  </AnimatePresence>
                </div>
            )}
            </nav>
            <div className="grid grid-cols-2 gap-2 border-t border-border px-4 pt-4 sm:hidden">
              <Link href="/wishlist" onClick={onClose} className="flex items-center justify-center gap-2 rounded-xl border border-border py-2.5 text-sm font-medium text-charcoal hover:border-brand hover:text-brand">
                <Heart size={16} /> Wishlist{wishCount > 0 ? ` (${wishCount})` : ""}
              </Link>
              <Link href="/compare" onClick={onClose} className="flex items-center justify-center gap-2 rounded-xl border border-border py-2.5 text-sm font-medium text-charcoal hover:border-brand hover:text-brand">
                <GitCompareArrows size={16} /> Compare{compareCount > 0 ? ` (${compareCount})` : ""}
              </Link>
            </div>
            <div className="space-y-2 p-4 sm:border-t sm:border-border">
              <Button asChild variant="outline" className="w-full">
                <a href={telLink(config)}>Call {config.phoneDisplay}</a>
              </Button>
            </div>
          </motion.aside>
        </>
      }
    </AnimatePresence>);

}
