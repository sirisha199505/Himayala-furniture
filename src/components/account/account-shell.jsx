"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Package, UserRound } from "lucide-react";
import { Container } from "@/components/layout/container";
import { useCustomer } from "@/store/customer";
import { cn } from "@/lib/utils";

const NAV = [
{ href: "/account", label: "My Orders", icon: Package, match: (p) => p === "/account" || p.startsWith("/account/orders") },
{ href: "/account/profile", label: "My Profile", icon: UserRound, match: (p) => p === "/account/profile" }];


export function initials(name = "") {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join("") || "?";
}

// Signed-in account area: a menu panel on the left, the page on the right.
export function AccountShell({ customer, title, children }) {
  const pathname = usePathname();
  const router = useRouter();
  const signOut = useCustomer((s) => s.signOut);

  return (
    <Container className="py-6 sm:py-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[17rem_1fr] lg:gap-8">
        <aside className="h-fit rounded-2xl border border-border bg-surface p-5 lg:sticky lg:top-28">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand text-base font-bold text-white">
              {initials(customer.name)}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold text-charcoal">{customer.name}</p>
              <p className="truncate text-xs text-warmbrown/70">{customer.email}</p>
            </div>
          </div>

          <nav className="mt-5 flex gap-1 border-t border-border pt-4 lg:flex-col" aria-label="Account">
            {NAV.map(({ href, label, icon: Icon, match }) =>
            <Link
              key={href}
              href={href}
              aria-current={match(pathname) ? "page" : undefined}
              className={cn(
                "flex flex-1 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors lg:flex-none",
                match(pathname) ? "bg-brand/10 text-brand" : "text-charcoal hover:bg-beige"
              )}>

                <Icon size={18} /> {label}
              </Link>
            )}
            <button
              onClick={() => {
                signOut();
                router.replace("/");
              }}
              className="flex flex-1 items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-charcoal transition-colors hover:bg-beige lg:flex-none">

              <LogOut size={18} /> Sign out
            </button>
          </nav>
        </aside>

        <section className="min-w-0">
          {title && <h1 className="mb-5 font-display text-2xl font-bold text-charcoal sm:text-3xl">{title}</h1>}
          {children}
        </section>
      </div>
    </Container>);

}
