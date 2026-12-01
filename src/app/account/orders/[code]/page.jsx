"use client";

import * as React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Loader2 } from "lucide-react";
import { AccountShell } from "@/components/account/account-shell";
import { useRequireCustomer } from "@/components/account/use-require-customer";
import { OrderDetails, OrderTimeline } from "@/components/account/order-tracking";
import { fetchMyOrder } from "@/lib/shop-api";

export default function TrackOrderPage() {
  const customer = useRequireCustomer();
  const { code } = useParams();
  const [order, setOrder] = React.useState(null);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (!customer) return;
    fetchMyOrder(code).then(setOrder).catch((e) => setError(e.message));
  }, [customer, code]);

  if (!customer) return null;

  return (
    <AccountShell customer={customer}>
      <Link href="/account" className="inline-flex items-center gap-1.5 text-sm text-warmbrown/80 hover:text-brand">
        <ArrowLeft size={16} /> My Orders
      </Link>
      <h1 className="mt-2 font-display text-2xl font-bold text-charcoal sm:text-3xl">Order {decodeURIComponent(code)}</h1>

      {error && <p className="mt-6 text-brand">{error}</p>}
      {!order && !error &&
      <p className="mt-6 flex items-center gap-2 text-muted">
          <Loader2 className="animate-spin" size={18} /> Loading…
        </p>
      }

      {order &&
      <>
          <p className="mt-1 text-sm text-warmbrown/75">Placed on {order.date}</p>
          <section className="mt-6 rounded-2xl border border-border bg-surface p-6">
            <h2 className="mb-5 text-sm font-semibold uppercase tracking-wide text-warmbrown/70">Track your order</h2>
            <OrderTimeline tracking={order.tracking} />
          </section>
          <div className="mt-6">
            <OrderDetails order={order} />
          </div>
        </>
      }
    </AccountShell>);

}
