"use client";

import * as React from "react";
import { Sofa, Inbox, ShoppingCart, Users } from "lucide-react";
import { BarChart3 } from "lucide-react";
import { getAnalytics } from "@/lib/api";
import { formatPrice } from "@/lib/utils";
import { useMounted } from "@/lib/use-mounted";

export default function AdminAnalytics() {
  const mounted = useMounted();
  const [summary, setSummary] = React.useState(null);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    if (!mounted) return;
    getAnalytics().
    then(setSummary).
    catch((e) => setError(e?.message || "Failed to load analytics"));
  }, [mounted]);

  if (!mounted) return null;

  // NOTE: getAnalytics() camelCases the payload, so read `revenueDelivered`,
  // never `revenue_delivered` — snake_case keys resolve to undefined and every
  // figure silently renders as ₹0.
  const money = (key) => summary ? formatPrice(Number(summary[key] ?? 0)) : "—";

  const kpis = [
  { label: "Products", value: summary?.products ?? "—", icon: Sofa },
  { label: "Leads", value: summary?.leads ?? "—", icon: Inbox },
  { label: "Orders", value: summary?.ordersValid ?? summary?.orders ?? "—", icon: ShoppingCart },
  { label: "Customers", value: summary?.customers ?? "—", icon: Users }];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-charcoal">Analytics</h1>
        <p className="mt-1 text-warmbrown/70">Live figures from your catalogue &amp; CRM.</p>
      </div>

      {error &&
      <div className="rounded-xl border border-brand/30 bg-brand/5 px-4 py-3 text-sm text-brand">{error}</div>
      }

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {kpis.map((k) =>
        <div key={k.label} className="rounded-2xl border border-border bg-surface p-5">
            <k.icon size={20} className="text-brand" />
            <div className="mt-4 font-sans text-2xl font-bold text-charcoal tabular-nums">{k.value}</div>
            <div className="text-sm text-muted">{k.label}</div>
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-brand/30 bg-brand/5 p-5">
          <span className="text-sm text-muted">Net revenue</span>
          <div className="mt-1 font-sans text-xl font-bold text-charcoal tabular-nums">
            {money("revenue")}
          </div>
          <p className="mt-1 text-xs text-muted">
            {summary ? `${summary.ordersBooked ?? 0} orders · cancelled & unpaid excluded` : "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <span className="text-sm text-muted">Delivered revenue</span>
          <div className="mt-1 font-sans text-xl font-bold text-success tabular-nums">
            {money("revenueDelivered")}
          </div>
          <p className="mt-1 text-xs text-muted">
            {summary ? `${summary.ordersDelivered ?? 0} delivered · realised` : "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <span className="text-sm text-muted">In pipeline</span>
          <div className="mt-1 font-sans text-xl font-bold text-walnut tabular-nums">
            {money("revenuePipeline")}
          </div>
          <p className="mt-1 text-xs text-muted">
            {summary ? `${summary.ordersPipeline ?? 0} not yet delivered` : "—"}
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <span className="text-sm text-muted">Cancelled</span>
          <div className="mt-1 font-sans text-xl font-bold text-muted tabular-nums">
            −{money("revenueCancelled")}
          </div>
          <p className="mt-1 text-xs text-muted">
            {summary ? `${summary.ordersCancelled ?? 0} cancelled · deducted` : "—"}
          </p>
        </div>
      </div>

      {/* Abandoned Razorpay attempts keep the default 'Processing' status but no
          money ever arrives, so they are held out of every revenue figure. */}
      {summary && (summary.ordersUnpaid ?? 0) > 0 &&
      <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-4 text-sm">
          <span className="font-semibold text-charcoal">
            {summary.ordersUnpaid} unpaid checkout {summary.ordersUnpaid === 1 ? "attempt" : "attempts"}
          </span>
          <span className="text-muted">
            {" "}worth {money("revenueUnpaid")} — payment was never completed, so
            they are excluded from net revenue.
          </span>
        </div>
      }

      <p className="text-xs text-muted">
        Net revenue = delivered + pipeline. Cancelled orders and failed or
        abandoned payments are never counted.
      </p>

      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface px-6 py-12 text-center">
        <BarChart3 size={28} className="text-muted" />
        <h2 className="mt-3 font-display text-lg font-semibold text-charcoal">
          Website traffic analytics
        </h2>
        <p className="mt-1 max-w-md text-sm text-warmbrown/70">
          Traffic trends and sources will appear here once a web-analytics
          provider (e.g. Google Analytics or Plausible) is connected.
        </p>
      </div>
    </div>);

}
