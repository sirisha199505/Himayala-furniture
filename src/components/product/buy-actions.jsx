"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ShoppingBag, Zap, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCart } from "@/store/cart";
import { useMounted } from "@/lib/use-mounted";

// Add to Cart / Buy Now for a product. Out-of-stock products show a disabled
// button instead. (Products without a price never reach the shop.)
//
// `size` and `className` exist because this renders both on the product page
// (a wide column) and inside the Quick View dialog (a narrow one). The labels
// are whitespace-nowrap, so a column too tight for them overflows rather than
// wrapping — the caller decides when the pair may sit side by side.
export function BuyActions({ slug, price, inStock = true, size = "lg", className }) {
  const mounted = useMounted();
  const router = useRouter();
  const cart = useCart();
  const [added, setAdded] = React.useState(false);

  const inCart = mounted && cart.has(slug);

  if (!inStock || !(price > 0)) {
    return (
      <Button size={size} variant="outline" className={cn("w-full", className)} disabled>
        Out of Stock
      </Button>);

  }

  function addToCart() {
    cart.add(slug, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  function buyNow() {
    if (!inCart) cart.add(slug, 1);
    router.push("/checkout");
  }

  return (
    <div className={cn("flex flex-col gap-3 sm:flex-row", className)}>
      {/* Buy Now is the only filled CTA in the block, so the primary action
          stays unambiguous. px-5 trims the size's generous padding, which is what the label
          needs at the narrowest two-up width (the 1024px breakpoint, where
          the info column halves). */}
      <Button
        size={size}
        variant="outline"
        className="flex-1 px-5"
        onClick={addToCart}>
        {added ?
        <><Check size={18} /> Added to Cart</> :
        <><ShoppingBag size={18} /> {inCart ? "Add Another" : "Add to Cart"}</>}
      </Button>
      <Button size={size} className="flex-1 px-5" onClick={buyNow}>
        <Zap size={18} /> Buy Now
      </Button>
    </div>);

}
