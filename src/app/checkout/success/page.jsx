"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Package, Loader2, Clock } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { OrderDetails, OrderTimeline } from "@/components/account/order-tracking";
import { fetchOrder } from "@/lib/shop-api";

function SuccessInner() {
  const params = useSearchParams();
  const orderCode = params.get("order");
  const token = params.get("t");

  const [order, setOrder] = React.useState(null);
  const [state, setState] = React.useState("loading"); // loading | ok | error

  React.useEffect(() => {
    if (!orderCode || !token) {
      setState("error");
      return;
    }
    let alive = true;
    fetchOrder(orderCode, token).
    then((o) => {
      if (!alive) return;
      setOrder(o);
      setState("ok");
    }).
    catch(() => alive && setState("error"));
    return () => {
      alive = false;
    };
  }, [orderCode, token]);

  // The API confirms payment with Razorpay itself; until it has, say so
  // rather than claiming the order is paid.
  const isTest = order?.paymentStatus === "test";
  const paid = order?.paymentStatus === "paid" || isTest;

  return (
    <Container className="py-8 sm:py-12">
      <div className="mx-auto max-w-xl">
        <div className="text-center">
          <div className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full ${paid || !order ? "bg-success/10 text-success" : "bg-bronze/15 text-walnut"}`}>
            {paid || !order ? <CheckCircle2 size={34} /> : <Clock size={34} />}
          </div>
          <h1 className="font-display text-3xl font-bold text-charcoal sm:text-4xl">
            {order && !paid ? "Confirming your payment" : "Order confirmed!"}
          </h1>
          <p className="mt-3 text-warmbrown/80">
            {order && !paid ?
            "We're waiting for the bank to confirm your payment. This page will show it once it does — you'll also get an email." :
            isTest ?
            "TEST ORDER — placed in test mode, no payment was taken. Track it below or under My Orders." :
            "Thank you — your payment was received and your order is confirmed."}
          </p>
          {orderCode &&
          <div className="mx-auto mt-6 inline-flex items-center gap-2 rounded-full border border-border bg-surface px-5 py-2.5 text-sm">
              <Package size={16} className="text-brand" />
              <span className="text-warmbrown/70">Order</span>
              <span className="font-semibold text-charcoal">{orderCode}</span>
            </div>
          }
        </div>

        {state === "loading" &&
        <div className="mt-8 flex items-center justify-center gap-2 text-muted">
            <Loader2 className="animate-spin" size={18} /> Loading your order…
          </div>
        }

        {state === "ok" && order &&
        <>
            {paid &&
          <section className="mt-8 rounded-2xl border border-border bg-surface p-6">
                <OrderTimeline tracking={order.tracking} />
              </section>
          }
            <div className="mt-6">
              <OrderDetails order={order} totalLabel={paid && !isTest ? "Total paid" : "Order total"} />
            </div>
          </>
        }

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button asChild size="lg">
            <Link href={orderCode ? `/account/orders/${encodeURIComponent(orderCode)}` : "/account"}>Track this order</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/products">Continue Shopping</Link>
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
