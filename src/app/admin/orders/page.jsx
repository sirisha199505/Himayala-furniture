"use client";

import { EntityManager } from "@/components/admin/entity-manager";
import { StatusPill } from "@/components/admin/status-pill";
import { formatPrice } from "@/lib/utils";

const statusColor = {
  Delivered: "bg-success/10 text-success",
  "In Production": "bg-bronze/15 text-walnut",
  "Out for Delivery": "bg-brand/10 text-brand",
  Processing: "bg-amber-100 text-amber-700",
  Cancelled: "bg-beige text-warmbrown"
};

// Payment state decides whether an order counts as revenue: 'created' and
// 'failed' are abandoned Razorpay attempts that keep the default 'Processing'
// status, so surfacing them here explains why they are missing from analytics.
const PAYMENT_LABEL = {
  paid: "Paid",
  cod_pending: "COD due",
  created: "Unpaid",
  // The gateway has the payment but hasn't settled it yet — common on a
  // redirect checkout where the customer left before we heard back.
  pending: "Processing",
  // Paid, but not the amount we priced. Needs a human.
  review: "Amount mismatch",
  failed: "Payment failed",
  // Placed in local test mode (no gateway) — nothing was charged.
  test: "Test order"
};

const paymentColor = {
  paid: "bg-success/10 text-success",
  cod_pending: "bg-bronze/15 text-walnut",
  created: "bg-beige text-warmbrown",
  pending: "bg-amber-100 text-amber-700",
  review: "bg-amber-100 text-amber-700",
  failed: "bg-brand/10 text-brand",
  test: "bg-sky-100 text-sky-700"
};

// Fulfilment stages, in the order an order moves through them.
const ORDER_STATUSES = [
"Processing",
"In Production",
"Out for Delivery",
"Delivered",
// Set automatically when a gateway reports a payment whose amount doesn't
// match what we priced — needs a human before anything ships.
"On Hold",
"Cancelled"];


// Filter dropdowns. `param` is the API query parameter the same filter maps to,
// so Export CSV returns exactly the rows on screen — the backend applies the
// identical rules in Services::Orders#filtered.
const ORDER_FILTERS = [
{
  key: "status",
  label: "Statuses",
  options: ORDER_STATUSES.map((s) => ({ value: s, label: s }))
},
{
  key: "paymentStatus",
  param: "payment_status",
  label: "Payments",
  options: Object.entries(PAYMENT_LABEL).map(([value, label]) => ({ value, label }))
}];

// Turn an order's line items into a readable product summary.
function productSummary(r) {
  const items = r.lineItems || r.line_items || [];
  if (Array.isArray(items) && items.length) {
    return items.
    map((li) => `${li.name}${li.qty > 1 ? ` ×${li.qty}` : ""}`).
    join(", ");
  }
  return "—";
}

// One-line delivery address: street, city, state – pincode.
function deliveryAddress(r) {
  const place = [r.city, r.state].filter(Boolean).join(", ");
  const parts = [r.address, place].filter(Boolean).join(", ");
  return [parts, r.pincode].filter(Boolean).join(" – ") || "";
}

// Read-only panel in the order dialog: everything needed to deliver it.
function DeliveryPanel({ values }) {
  const items = values.lineItems || values.line_items || [];
  const address = deliveryAddress(values);
  return (
    <div className="space-y-4 rounded-xl border border-border bg-beige/40 p-4 text-sm">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Mobile</p>
          {values.phone ?
          <a href={`tel:${values.phone}`} className="font-medium text-brand hover:underline">
              {values.phone}
            </a> :
          <p className="text-muted">Not provided</p>}
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Email</p>
          <p className="break-all text-charcoal">{values.email || "—"}</p>
        </div>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted">Delivery address</p>
        <p className="whitespace-pre-line text-charcoal">{address || "Not provided"}</p>
      </div>
      {Array.isArray(items) && items.length > 0 &&
      <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Products</p>
          <ul className="mt-1 space-y-1">
            {items.map((li, i) =>
          <li key={li.slug || i} className="flex justify-between gap-3">
                <span className="text-charcoal">
                  {li.name} <span className="text-muted">× {li.qty}</span>
                </span>
                <span className="shrink-0 text-charcoal">{formatPrice((li.price || 0) * (li.qty || 1))}</span>
              </li>
          )}
          </ul>
        </div>
      }
    </div>);

}

export default function AdminOrders() {
  return (
    <EntityManager
      entity="orders"
      title="Orders"
      singular="Order"
      description="Recent orders across all channels. Filter by fulfilment status or payment state, and update the order status."
      canCreate={false}
      filters={ORDER_FILTERS}
      columns={[
      { key: "code", label: "Order" },
      {
        key: "customer",
        label: "Customer",
        render: (r) =>
        <div className="min-w-0">
            <p className="line-clamp-1 text-charcoal">{r.customer}</p>
            {r.phone &&
          <a href={`tel:${r.phone}`} className="text-xs text-brand hover:underline">
                {r.phone}
              </a>
          }
          </div>

      },
      {
        key: "address",
        label: "Deliver To",
        render: (r) => {
          const a = deliveryAddress(r);
          return a ?
          <span className="line-clamp-2 max-w-xs text-warmbrown" title={a}>{a}</span> :
          <span className="text-muted">—</span>;
        }
      },
      {
        key: "products",
        label: "Products",
        render: (r) =>
        <span className="line-clamp-2 text-charcoal">{productSummary(r)}</span>

      },
      { key: "items", label: "Qty" },
      { key: "total", label: "Total", render: (r) => formatPrice(r.total) },
      {
        key: "status",
        label: "Status",
        render: (r) =>
        <StatusPill className={statusColor[r.status]}>{r.status}</StatusPill>

      },
      {
        key: "paymentStatus",
        label: "Payment",
        render: (r) => {
          const ps = r.paymentStatus ?? r.payment_status;
          if (!ps) return <span className="text-muted">—</span>;
          return (
            <StatusPill className={paymentColor[ps]}>
                {PAYMENT_LABEL[ps] ?? ps}
              </StatusPill>);

        }
      },
      { key: "date", label: "Date" }]
      }
      fields={[
      { name: "code", label: "Order Code", readOnly: true },
      { name: "customer", label: "Customer", readOnly: true },
      {
        name: "delivery",
        label: "Contact & Delivery",
        type: "custom",
        full: true,
        render: ({ record }) => <DeliveryPanel values={record || {}} />
      },
      { name: "items", label: "Qty", type: "number", readOnly: true },
      { name: "total", label: "Total (₹)", type: "number", readOnly: true },
      {
        name: "status",
        label: "Status",
        type: "select",
        required: true,
        options: ORDER_STATUSES
      },
      { name: "date", label: "Date", readOnly: true }]
      } />);

}
