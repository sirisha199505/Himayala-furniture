"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, MapPin, Package, User, UserRound, X } from "lucide-react";
import { initials } from "@/components/account/account-shell";
import { useCustomer } from "@/store/customer";
import { useMounted } from "@/lib/use-mounted";

const LINKS = [
{ href: "/account", label: "My Orders", icon: Package },
{ href: "/account", label: "Track Order", icon: MapPin },
{ href: "/account/profile", label: "My Profile", icon: UserRound }];


// Header account control. Signed out: a person icon linking to Sign in.
// Signed in: the shopper's initials, opening an account panel from the right.
export function AccountMenu() {
  const mounted = useMounted();
  const { customer, token, signOut } = useCustomer();
  const [open, setOpen] = React.useState(false);
  const router = useRouter();
  const pathname = usePathname();

  React.useEffect(() => setOpen(false), [pathname]);
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!mounted || !token || !customer) {
    return (
      <Link
        href="/account/login"
        aria-label="Sign in"
        className="flex h-10 w-10 items-center justify-center rounded-full text-charcoal transition-colors hover:bg-beige hover:text-brand">

        <User size={19} />
      </Link>);

  }

  const firstName = customer.name?.split(/\s+/)[0];

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Open my account"
        aria-expanded={open}
        className="flex items-center gap-2 rounded-full p-0.5 pr-1 transition-colors hover:bg-beige sm:pr-3">

        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-sm font-bold text-white">
          {initials(customer.name)}
        </span>
        <span className="hidden max-w-[7rem] truncate text-sm font-medium text-charcoal sm:block">
          Hi, {firstName}
        </span>
      </button>

      <AnimatePresence>
        {open &&
        <>
            <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[60] bg-charcoal/50 backdrop-blur-sm" />

            <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", ease: [0.22, 1, 0.36, 1], duration: 0.32 }}
            aria-label="My account"
            className="fixed right-0 top-0 z-[70] flex h-full w-[86%] max-w-sm flex-col bg-surface shadow-elevated">

              <div className="flex items-start justify-between gap-3 bg-charcoal px-5 py-6 text-white">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand text-lg font-bold">
                    {initials(customer.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-lg font-semibold">{customer.name}</p>
                    <p className="truncate text-sm text-white/70">{customer.email}</p>
                    {customer.phone && <p className="text-sm text-white/70">{customer.phone}</p>}
                  </div>
                </div>
                <button
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="rounded-full p-1.5 hover:bg-white/10">

                  <X size={20} />
                </button>
              </div>

              <nav className="flex-1 space-y-1 p-3">
                {LINKS.map(({ href, label, icon: Icon }) =>
              <Link
                key={label}
                href={href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-base font-medium text-charcoal hover:bg-beige hover:text-brand">

                    <Icon size={20} /> {label}
                  </Link>
              )}
              </nav>

              <div className="border-t border-border p-3">
                <button
                onClick={() => {
                  signOut();
                  setOpen(false);
                  router.replace("/");
                }}
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-base font-medium text-charcoal hover:bg-beige hover:text-brand">

                  <LogOut size={20} /> Sign out
                </button>
              </div>
            </motion.aside>
          </>
        }
      </AnimatePresence>
    </>);

}
