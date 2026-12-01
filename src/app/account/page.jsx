"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronRight, Loader2, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccountShell } from "@/components/account/account-shell";
import { useRequireCustomer } from "@/components/account/use-require-customer";
import { fetchMyOrders } from "@/lib/shop-api";
import { cn, formatPrice } from "@/lib/utils";

const STATUS_STYLE = {
  Delivered: "bg-success/10 text-success",
  Cancelled: "bg-brand/10 text-brand"
};

export default function AccountPage() {
  const customer = useRequireCustomer();
  const [orders, setOrders] = React.useState(null);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (!customer) return;
    fetchMyOrders().then(setOrders).catch((e) => setError(e.message));
  }, [customer]);

  if (!customer) return null;

  return (
    <AccountShell customer={customer} title="My Orders">
      {error && <p className="text-sm text-brand">{error}</p>}
      {!orders && !error &&
      <p className="flex items-center gap-2 text-muted">
          <Loader2 className="animate-spin" size={18} /> Loading your orders…
        </p>
      }

      {orders?.length === 0 &&
      <div className="rounded-2xl border border-dashed border-border bg-surface p-10 text-center">
          <Package className="mx-auto text-muted" size={32} />
          <p className="mt-3 text-warmbrown/80">You haven't placed any orders yet.</p>
          <Button asChild className="mt-5">
            <Link href="/products">Start shopping</Link>
          </Button>
        </div>
      }

      {orders?.length > 0 &&
      <ul className="space-y-3">
          {orders.map((o) =>
        <li key={o.code}>
              <Link
            href={`/account/orders/${encodeURIComponent(o.code)}`}
            className="flex items-center gap-4 rounded-2xl border border-border bg-surface px-5 py-4 transition-shadow hover:shadow-soft">

                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-beige text-walnut">
                  <Package size={20} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-charcoal">{o.code}</span>
                  <span className="block truncate text-sm text-warmbrown/75">
                    {o.firstItem}
                    {o.items > 1 && ` + ${o.items - 1} more`} · {o.date}
                  </span>
                </span>
                <span className="hidden text-right sm:block">
                  <span className="block font-semibold text-charcoal">{formatPrice(o.total)}</span>
                  <span className={cn("mt-1 inline-block rounded-full px-2.5 py-0.5 text-xs font-medium", STATUS_STYLE[o.status] ?? "bg-bronze/15 text-walnut")}>
                    {o.status}
                  </span>
                </span>
                <ChevronRight className="shrink-0 text-muted" size={18} />
              </Link>
            </li>
        )}
        </ul>
      }
    </AccountShell>);

}
