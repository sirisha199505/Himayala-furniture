import { Check, XCircle, MapPin } from "lucide-react";
import { cn, formatPrice } from "@/lib/utils";

// Progress through the fulfilment stages the API reports in `order.tracking`.
export function OrderTimeline({ tracking }) {
  if (!tracking) return null;
  if (tracking.cancelled) {
    return (
      <p className="flex items-center gap-2 rounded-xl bg-brand/5 px-4 py-3 text-sm font-medium text-brand">
        <XCircle size={18} /> This order was cancelled.
      </p>);

  }

  return (
    <ol className="grid grid-cols-4 gap-1">
      {tracking.stages.map((s, i) =>
      <li key={s.label} className="relative flex flex-col items-center text-center">
          {i > 0 &&
        <span
          aria-hidden
          className={cn("absolute right-1/2 top-4 h-0.5 w-full -translate-y-1/2", s.done ? "bg-success" : "bg-border")} />

        }
          <span
          className={cn(
            "relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold",
            s.done ? "border-success bg-success text-white" : "border-border bg-surface text-muted",
            s.current && "ring-4 ring-success/20"
          )}>

            {s.done ? <Check size={16} /> : i + 1}
          </span>
          <span className={cn("mt-2 text-[11px] leading-tight sm:text-xs", s.current ? "font-semibold text-charcoal" : "text-warmbrown/70")}>
            {s.label}
          </span>
        </li>
      )}
    </ol>);

}

// Items, total and delivery address — shared by the confirmation page and
// the order-tracking page.
export function OrderDetails({ order, totalLabel = "Total paid" }) {
  const address = order.customer &&
  [order.customer.address, order.customer.city, order.customer.state, order.customer.pincode].
  filter(Boolean).join(", ");

  return (
    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
      <ul className="divide-y divide-border px-6">
        {(order.lineItems || []).map((li) =>
        <li key={li.slug} className="flex justify-between gap-3 py-3 text-sm">
            <span className="min-w-0 text-charcoal">
              {li.name} <span className="text-muted">× {li.qty}</span>
            </span>
            <span className="shrink-0 font-medium text-charcoal">{formatPrice(li.price * li.qty)}</span>
          </li>
        )}
      </ul>
      <div className="flex justify-between border-t border-border px-6 py-4">
        <span className="font-semibold text-charcoal">{totalLabel}</span>
        <span className="font-bold text-charcoal">{formatPrice(order.total)}</span>
      </div>
      {address &&
      <div className="border-t border-border px-6 py-4 text-sm">
          <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-warmbrown/70">
            <MapPin size={13} /> Delivery to
          </p>
          <p className="text-charcoal">{order.customer.name}</p>
          <p className="text-warmbrown/80">{address}</p>
          {order.customer.phone && <p className="text-warmbrown/80">{order.customer.phone}</p>}
        </div>
      }
    </div>);

}
