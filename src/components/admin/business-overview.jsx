"use client";

import { IndianRupee, CheckCircle2, Clock, XCircle } from "lucide-react";
import { formatPrice } from "@/lib/utils";

// Commerce headline for the admin dashboard — shown to Super Admins AND Admins.
// This used to live on the separate Analytics page, which no longer exists.
//
// Colour rule for this row: the VALUES all wear ink (white on the lead tile,
// charcoal on the rest) — never a status hue. Four differently-coloured numbers
// on four differently-tinted cards is what made this row read as a set of
// mismatched buttons. State is carried by the icon beside the label instead, and
// emphasis by exactly one dark "lead" tile, so the eye lands on net revenue
// first. Icons clear 3:1 on their surface; every text token clears 4.5:1.
//
// NOTE: getAnalytics() camelCases the payload, so read `revenueDelivered`,
// never `revenue_delivered` — snake_case keys resolve to undefined and every
// figure silently renders as ₹0.
export function BusinessOverview({ summary, error }) {
  const money = (key) => summary ? formatPrice(Number(summary[key] ?? 0)) : "—";
  const count = (key) => summary?.[key] ?? 0;

  const tiles = [
  {
    label: "Delivered revenue",
    value: money("revenueDelivered"),
    sub: summary ? `${count("ordersDelivered")} delivered · realised` : "—",
    icon: CheckCircle2,
    tone: "text-success"
  },
  {
    label: "In pipeline",
    value: money("revenuePipeline"),
    sub: summary ? `${count("ordersPipeline")} not yet delivered` : "—",
    icon: Clock,
    tone: "text-bronze"
  },
  {
    label: "Cancelled",
    value: summary ? `−${money("revenueCancelled")}` : "—",
    sub: summary ? `${count("ordersCancelled")} cancelled · deducted` : "—",
    icon: XCircle,
    tone: "text-muted"
  }];


  return (
    <div className="space-y-3">
      <h2 className="font-display text-lg font-semibold text-charcoal">
        Business Overview
      </h2>

      {error &&
      <div className="rounded-xl border border-brand/30 bg-brand/5 px-4 py-3 text-sm text-brand">
          {error}
        </div>
      }

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Lead tile — the one number the dashboard is for. */}
        <div className="rounded-2xl bg-charcoal p-5 text-white">
          <div className="flex items-center gap-2">
            <IndianRupee size={15} className="text-bronze" />
            <span className="text-sm text-white/70">Net revenue</span>
          </div>
          <div className="mt-2 font-sans text-3xl font-bold">
            {money("revenue")}
          </div>
          <p className="mt-1 text-xs text-white/60">
            {summary ?
            `${count("ordersBooked")} orders · cancelled & unpaid excluded` :
            "—"}
          </p>
        </div>

        {tiles.map((t) =>
        <div
          key={t.label}
          className="rounded-2xl border border-border bg-surface p-5">

            <div className="flex items-center gap-2">
              <t.icon size={15} className={t.tone} />
              <span className="text-sm text-muted">{t.label}</span>
            </div>
            <div className="mt-2 font-sans text-2xl font-bold text-charcoal">
              {t.value}
            </div>
            <p className="mt-1 text-xs text-muted">{t.sub}</p>
          </div>
        )}
      </div>

      <p className="text-xs text-muted">
        Net revenue = delivered + pipeline. Cancelled orders and failed or
        abandoned payments are never counted.
      </p>

      {/* Abandoned Razorpay attempts keep the default 'Processing' status but no
          money ever arrives, so they are held out of every revenue figure. */}
      {summary && count("ordersUnpaid") > 0 &&
      <div className="rounded-2xl border border-dashed border-border bg-surface px-5 py-4 text-sm">
          <span className="font-semibold text-charcoal">
            {count("ordersUnpaid")} unpaid checkout{" "}
            {count("ordersUnpaid") === 1 ? "attempt" : "attempts"}
          </span>
          <span className="text-muted">
            {" "}worth {money("revenueUnpaid")} — payment was never completed, so
            they are excluded from net revenue.
          </span>
        </div>
      }
    </div>);

}
