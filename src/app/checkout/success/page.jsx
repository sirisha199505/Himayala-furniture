"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Package, Loader2, MapPin, XCircle, Clock, AlertTriangle } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/utils";
import { fetchOrder } from "@/lib/checkout";

const METHOD_LABEL = { cod: "Cash on Delivery", razorpay: "Paid Online", hdfc: "Paid Online" };
const PAY_LABEL = {
  paid: "Paid",
  cod_pending: "Pay on delivery",
  created: "Awaiting payment",
  pending: "Payment processing",
  review: "Under review",
  failed: "Payment failed"
};

// This page is where HDFC returns the customer, so it is NOT always good news
// — they may have cancelled or been declined. The headline comes from the
// order's real payment status rather than assuming success.
const OUTCOMES = {
  paid: {
    icon: CheckCircle2, tone: "bg-success/10 text-success",
    title: "Payment successful!",
    body: "Thank you for your purchase. Your order is confirmed and being processed."
  },
  cod_pending: {
    icon: CheckCircle2, tone: "bg-success/10 text-success",
    title: "Order placed!",
    body: "Thank you — your order is confirmed. Pay in cash when it's delivered."
  },
  pending: {
    icon: Clock, tone: "bg-amber-100 text-amber-700",
    title: "Payment processing",
    body: "Your bank hasn't confirmed the payment yet. This page updates itself — please don't pay again."
  },
  created: {
    icon: Clock, tone: "bg-amber-100 text-amber-700",
    title: "Awaiting payment",
    body: "We haven't received a payment for this order yet. If money has left your account, contact us with the order number and we'll sort it out."
  },
  review: {
    icon: AlertTriangle, tone: "bg-amber-100 text-amber-700",
    title: "Order under review",
    body: "We've received a payment but the amount doesn't match this order. Our team will contact you — please don't pay again."
  },
  failed: {
    icon: XCircle, tone: "bg-red-100 text-red-600",
    title: "Payment not completed",
    body: "The payment didn't go through and you have not been charged. You can try again, or place the order as Cash on Delivery."
  }
};

// How long to keep re-checking a payment the bank hasn't settled yet. Each
// fetch makes the API re-ask HDFC, so this is a real status refresh.
const POLL_MS = 4000;
const POLL_LIMIT = 5;

function SuccessInner() {
  const params = useSearchParams();
  // `order`/`t` come from the COD and Razorpay paths; `code`/`token` from the
  // HDFC return redirect. Accept both.
  const orderCode = params.get("order") || params.get("code");
  const token = params.get("t") || params.get("token");

  const [order, setOrder] = React.useState(null);
  const [state, setState] = React.useState("loading"); // loading | ok | error

  React.useEffect(() => {
    if (!orderCode || !token) {
      setState("error");
      return;
    }

    let alive = true;
    let tries = 0;
    let timer;

    const load = () => {
      fetchOrder(orderCode, token).
      then((o) => {
        if (!alive) return;
        setOrder(o);
        setState("ok");
        // Keep checking while the bank is still deciding.
        if (["created", "pending"].includes(o.payment_status) && tries < POLL_LIMIT) {
          tries += 1;
          timer = setTimeout(load, POLL_MS);
        }
      }).
      catch(() => alive && setState("error"));
    };

    load();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [orderCode, token]);

  const outcome =
  OUTCOMES[order?.payment_status] ||
  (state === "loading" ? OUTCOMES.pending : OUTCOMES.created);
  const OutcomeIcon = outcome.icon;
  const failed = order?.payment_status === "failed";

  return (
    <Container className="py-14 sm:py-20">
      <div className="mx-auto max-w-xl">
        {/* Header */}
        <div className="text-center">
          <div className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full ${outcome.tone}`}>
            <OutcomeIcon size={34} />
          </div>
          <h1 className="font-display text-3xl font-bold text-charcoal sm:text-4xl">
            {state === "loading" ? "Checking your payment…" : outcome.title}
          </h1>
          <p className="mt-3 text-warmbrown/80">
            {state === "loading" ?
            "One moment while we confirm this with your bank." :
            outcome.body}
          </p>
          {orderCode &&
          <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-5 py-2.5 text-sm">
              <Package size={16} className="text-brand" />
              <span className="text-warmbrown/70">Order</span>
              <span className="font-semibold text-charcoal">{orderCode}</span>
            </div>
          }
        </div>

        {/* Order details */}
        {state === "loading" &&
        <div className="mt-8 flex items-center justify-center gap-2 text-muted">
            <Loader2 className="animate-spin" size={18} /> Loading your order…
          </div>
        }

        {state === "ok" && order &&
        <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-6 py-4">
              <span className="text-sm font-semibold uppercase tracking-wide text-warmbrown/70">
                Order Details
              </span>
              <div className="flex items-center gap-2 text-xs">
                <span className="rounded-full bg-beige px-2.5 py-1 font-medium text-warmbrown">
                  {METHOD_LABEL[order.payment_method] || order.payment_method}
                </span>
                {/* Skip the status badge for COD — "Cash on Delivery" already says it. */}
                {order.payment_status !== "cod_pending" &&
                <span className="rounded-full bg-brand/10 px-2.5 py-1 font-medium text-brand">
                  {PAY_LABEL[order.payment_status] || order.payment_status}
                </span>
                }
              </div>
            </div>

            <ul className="divide-y divide-border px-6">
              {(order.line_items || []).map((li) =>
            <li key={li.slug} className="flex justify-between gap-3 py-3 text-sm">
                  <span className="min-w-0 text-charcoal">
                    {li.name} <span className="text-muted">× {li.qty}</span>
                  </span>
                  <span className="shrink-0 font-medium text-charcoal">
                    {formatPrice(li.price * li.qty)}
                  </span>
                </li>
            )}
            </ul>

            <div className="flex justify-between border-t border-border px-6 py-4">
              <span className="font-semibold text-charcoal">Total</span>
              <span className="font-bold text-charcoal">{formatPrice(order.total)}</span>
            </div>

            {order.customer &&
          <div className="border-t border-border px-6 py-4">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-warmbrown/70">
                  <MapPin size={13} /> Delivery to
                </p>
                <p className="text-sm text-charcoal">{order.customer.name}</p>
                <p className="text-sm text-warmbrown/80">
                  {[order.customer.address, order.customer.city, order.customer.state, order.customer.pincode].
                filter(Boolean).join(", ")}
                </p>
                {order.customer.phone &&
            <p className="text-sm text-warmbrown/80">{order.customer.phone}</p>
            }
              </div>
          }
          </div>
        }

        <p className="mt-6 text-center text-sm text-warmbrown/70">
          {failed ?
          "Nothing has been charged. Your cart is still available if you'd like to try again." :
          "Our team will contact you shortly to arrange delivery and installation."}
        </p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {failed &&
          <Button asChild size="lg">
              <Link href="/checkout">Try payment again</Link>
            </Button>
          }
          <Button asChild size="lg" variant={failed ? "outline" : undefined}>
            <Link href="/products">Continue Shopping</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/">Back to Home</Link>
          </Button>
        </div>
      </div>
    </Container>);

}

export default function CheckoutSuccessPage() {
  return (
    <React.Suspense fallback={null}>
      <SuccessInner />
    </React.Suspense>);

}
