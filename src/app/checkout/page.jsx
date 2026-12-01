"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, CreditCard, ShieldCheck } from "lucide-react";
import { Container } from "@/components/layout/container";
import { Button } from "@/components/ui/button";
import { formatPrice, PHONE_INPUT_PROPS } from "@/lib/utils";
import { useCart } from "@/store/cart";
import { useCatalog } from "@/components/providers/catalog-provider";
import { useRequireCustomer } from "@/components/account/use-require-customer";
import { createPaymentOrder, verifyPayment } from "@/lib/shop-api";
import { SITE } from "@/lib/site";

const RAZORPAY_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";

// Razorpay's checkout script, loaded once on demand.
function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const el = document.createElement("script");
    el.src = RAZORPAY_SCRIPT;
    el.onload = resolve;
    el.onerror = () => reject(new Error("Couldn't load the payment window. Check your connection and try again."));
    document.body.appendChild(el);
  });
}

export default function CheckoutPage() {
  const customer = useRequireCustomer();
  const router = useRouter();
  const cart = useCart();
  const { productBySlug, loading } = useCatalog();
  const [form, setForm] = React.useState({
    name: "", phone: "", address: "", city: "", state: "", pincode: ""
  });
  const [status, setStatus] = React.useState("idle"); // idle | processing
  const [error, setError] = React.useState("");
  const [pin, setPin] = React.useState({ status: "idle", msg: "" }); // idle|loading|ok|error

  const lines = cart.items.
  map((i) => ({ ...i, product: productBySlug(i.slug) })).
  filter((l) => l.product);
  const subtotal = lines.reduce((s, l) => s + (l.product.price || 0) * l.qty, 0);

  function set(k, v) {
    setForm((f) => ({ ...f, [k]: v }));
    if (k === "pincode") lookupPincode(v);
  }

  // India Post lookup: fill District (city) + State from a 6-digit pincode.
  async function lookupPincode(value) {
    const code = String(value || "").replace(/\D/g, "");
    if (code.length !== 6) {
      setPin({ status: "idle", msg: "" });
      return;
    }
    setPin({ status: "loading", msg: "Detecting location…" });
    try {
      const res = await fetch(`https://api.postalpincode.in/pincode/${code}`);
      const data = await res.json();
      const rec = Array.isArray(data) ? data[0] : null;
      const po = rec?.Status === "Success" ? rec.PostOffice?.[0] : null;
      if (po) {
        // Only apply if the pincode hasn't changed since we fired the request.
        setForm((f) =>
        f.pincode.replace(/\D/g, "") === code ?
        { ...f, city: po.District || f.city, state: po.State || f.state } :
        f
        );
        setPin({ status: "ok", msg: `${po.District}, ${po.State}` });
      } else {
        setPin({ status: "error", msg: "Pincode not found — enter city & state manually" });
      }
    } catch {
      setPin({ status: "error", msg: "Couldn't detect — enter city & state manually" });
    }
  }

  // Prefill delivery contact from the account once it has loaded.
  React.useEffect(() => {
    if (!customer) return;
    setForm((f) => ({ ...f, name: f.name || customer.name || "", phone: f.phone || customer.phone || "" }));
  }, [customer]);

  const items = cart.items.map((i) => ({ slug: i.slug, qty: i.qty }));

  function fail(message) {
    setError(message);
    setStatus("idle");
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    if (lines.length === 0) return fail("Your cart is empty.");
    setStatus("processing");

    try {
      const order = await createPaymentOrder(items, form);
      const successUrl = `/checkout/success?order=${encodeURIComponent(order.orderCode)}&t=${encodeURIComponent(order.token)}`;

      // Local test mode: the server placed the order without a gateway.
      if (order.testMode) {
        cart.clear();
        router.push(successUrl);
        return;
      }

      await loadRazorpay();

      const rzp = new window.Razorpay({
        key: order.keyId,
        order_id: order.razorpayOrderId,
        amount: order.amount,
        currency: order.currency,
        name: SITE.name,
        description: `Order ${order.orderCode}`,
        prefill: order.prefill,
        theme: { color: "#c54a11" },
        handler: async (resp) => {
          try {
            await verifyPayment(resp);
            cart.clear();
            router.push(successUrl);
          } catch (err) {
            fail(err.message);
          }
        },
        modal: { ondismiss: () => fail("Payment was cancelled. Your cart is saved — try again when you're ready.") }
      });
      rzp.on("payment.failed", (resp) => fail(resp?.error?.description || "Payment failed. Please try again."));
      rzp.open();
    } catch (err) {
      fail(err?.message || "Something went wrong. Please try again.");
    }
  }

  if (!customer) return null;

  // Same as the cart page: don't call the cart empty before the live
  // catalogue has had a chance to resolve its items.
  if (loading && lines.length < cart.items.length) {
    return (
      <Container className="flex min-h-[50vh] items-center justify-center gap-2 text-muted">
        <Loader2 className="animate-spin" size={18} /> Loading your cart…
      </Container>);

  }

  if (lines.length === 0) {
    return (
      <Container className="py-12 text-center sm:py-16">
        <h1 className="font-display text-3xl font-bold text-charcoal">Checkout</h1>
        <p className="mt-2 text-warmbrown/70">Your cart is empty.</p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/products">Shop Products</Link>
        </Button>
      </Container>);

  }

  const processing = status === "processing";

  return (
    <Container className="py-6 sm:py-10">
      <h1 className="font-display text-3xl font-bold text-charcoal sm:text-4xl">
        Checkout
      </h1>

      {error &&
      <div className="mt-5 rounded-xl border border-brand/30 bg-brand/5 px-4 py-3 text-sm text-brand">
          {error}
        </div>
      }

      <form
        onSubmit={onSubmit}
        className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">

        {/* Details + payment */}
        <div className="space-y-6 lg:col-span-7">
          <section className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="mb-4 font-display text-lg font-semibold text-charcoal">
              Delivery Details
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Recipient Name" name="name" form={form} set={set} />
              <Field
                label="Mobile Number"
                name="phone"
                placeholder="10-digit mobile number"
                inputProps={PHONE_INPUT_PROPS}
                form={form}
                set={set} />
              <Field
                label="Address"
                name="address"
                form={form}
                set={set}
                className="sm:col-span-2" />

              {/* Pincode drives city/state via India Post lookup */}
              <div>
                <label htmlFor="pincode" className="mb-1.5 block text-sm font-medium text-charcoal">
                  Pincode <span className="text-brand">*</span>
                </label>
                <input
                  id="pincode"
                  name="pincode"
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={6}
                  value={form.pincode}
                  onChange={(e) => set("pincode", e.target.value.replace(/\D/g, ""))}
                  className="w-full rounded-xl border border-border bg-ivory px-4 py-2.5 text-sm outline-none focus:border-brand" />

                {pin.msg &&
                <p
                  className={`mt-1 text-xs ${
                  pin.status === "error" ?
                  "text-brand" :
                  pin.status === "ok" ?
                  "text-success" :
                  "text-muted"}`
                  }>

                    {pin.status === "loading" && "⏳ "}
                    {pin.status === "ok" && "📍 "}
                    {pin.msg}
                  </p>
                }
              </div>
              <div className="hidden sm:block" />

              <Field label="City / District" name="city" form={form} set={set} />
              <Field label="State" name="state" form={form} set={set} />
            </div>
          </section>

          <section className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="mb-4 font-display text-lg font-semibold text-charcoal">
              Payment Method
            </h2>
            <div className="flex items-center gap-3 rounded-xl border border-brand bg-brand/5 p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white">
                <CreditCard size={20} />
              </span>
              <span className="flex-1">
                <span className="block font-semibold text-charcoal">Pay Online</span>
                <span className="block text-xs text-warmbrown/70">
                  UPI, cards, net banking or wallets — secured by Razorpay.
                </span>
              </span>
            </div>
          </section>
        </div>

        {/* Summary */}
        <aside className="lg:col-span-5">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <h2 className="font-display text-lg font-semibold text-charcoal">
              Order Summary
            </h2>
            <ul className="mt-4 space-y-3">
              {lines.map(({ slug, qty, product }) =>
              <li key={slug} className="flex justify-between gap-3 text-sm">
                  <span className="min-w-0 text-warmbrown/80">
                    {product.name} <span className="text-muted">× {qty}</span>
                  </span>
                  <span className="shrink-0 font-medium text-charcoal">
                    {formatPrice(product.price * qty)}
                  </span>
                </li>
              )}
            </ul>
            <div className="mt-4 flex justify-between border-t border-border pt-4 text-base">
              <span className="font-semibold text-charcoal">Total</span>
              <span className="font-bold text-charcoal">{formatPrice(subtotal)}</span>
            </div>

            <Button
              type="submit"
              size="lg"
              className="mt-5 w-full"
              disabled={processing}>

              {processing ?
              <><Loader2 className="animate-spin" size={18} /> Processing…</> :
              `Pay ${formatPrice(subtotal)}`}
            </Button>

            <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted">
              <ShieldCheck size={14} /> Payments are encrypted and processed by Razorpay
            </p>
          </div>
        </aside>
      </form>
    </Container>);

}

function Field({ label, name, type = "text", required = true, placeholder, inputProps, form, set, className }) {
  return (
    <div className={className}>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-charcoal">
        {label} {required && <span className="text-brand">*</span>}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        {...inputProps}
        value={form[name]}
        onChange={(e) => set(name, e.target.value)}
        className="w-full rounded-xl border border-border bg-ivory px-4 py-2.5 text-sm outline-none focus:border-brand" />

    </div>);

}
