"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Heart, GitCompareArrows, Search, ShoppingBag, Check } from "lucide-react";

import { cn, formatPrice } from "@/lib/utils";
import { Rating } from "@/components/ui/rating";
import { QuickView } from "@/components/product/quick-view";
import { useWishlist, useCompare } from "@/store/wishlist";
import { useCart } from "@/store/cart";
import { useMounted } from "@/lib/use-mounted";

function ProductCardBase({ product, removeFromWishlistOnAdd = false }) {
  const mounted = useMounted();
  const [imgError, setImgError] = React.useState(false);
  const wishlist = useWishlist();
  const compare = useCompare();
  const cart = useCart();
  const [added, setAdded] = React.useState(false);
  const wished = mounted && wishlist.has(product.slug);
  const compared = mounted && compare.has(product.slug);
  const cover = product.images?.[0];
  const purchasable = product.price > 0 && product.inStock !== false;
  // First admin badge (or the Best Seller / New flag) as the red deal tag.
  const tag = (Array.isArray(product.badges) && product.badges[0]) || (product.bestSeller ? "Best Seller" : product.isNew ? "New" : null);
  const discount =
  product.mrp && product.mrp > product.price ?
  Math.round((product.mrp - product.price) / product.mrp * 100) :
  0;

  function addToCart() {
    cart.add(product.slug, 1);
    // On the wishlist page, moving an item to the cart should remove it here.
    if (removeFromWishlistOnAdd && wishlist.has(product.slug)) {
      wishlist.remove(product.slug);
    }
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  }

  // Caspian-style: a clean square photo with the actions on a rail at its
  // right edge (on hover with a mouse, always shown on touch screens), then
  // just the name and price below — no box around the card.
  return (
    <div className="group relative flex h-full flex-col">
      <div className="relative aspect-square overflow-hidden bg-beige">
        <Link href={`/products/${product.slug}`} aria-label={product.name}>
          {imgError || !cover ?
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-beige to-brand-50 p-4 text-center">
              <span className="font-display text-sm font-semibold text-warmbrown/70">
                {product.name}
              </span>
            </div> :

          <Image
            src={cover}
            alt={product.name}
            quality={90}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            onError={() => setImgError(true)}
            className="object-cover transition-transform duration-[1.2s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105" />
          }
        </Link>

        {discount > 0 &&
        <span className="pointer-events-none absolute right-2 top-2 bg-bronze px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-white sm:right-3 sm:top-3 sm:px-2.5 sm:py-1">
            Sale
          </span>
        }

        {/* Action rail */}
        <div className="absolute right-2 top-9 flex flex-col gap-2 transition-all duration-300 sm:right-3 sm:top-11 lg:translate-x-3 lg:opacity-0 lg:group-hover:translate-x-0 lg:group-hover:opacity-100 lg:group-focus-within:translate-x-0 lg:group-focus-within:opacity-100">
          <IconButton
            active={wished}
            label={wished ? "Remove from wishlist" : "Add to wishlist"}
            onClick={() => wishlist.toggle(product.slug)}>

            <Heart size={17} className={wished ? "fill-current" : ""} />
          </IconButton>
          <IconButton
            active={added}
            label={!purchasable ? "Out of stock" : added ? "Added to cart" : "Add to cart"}
            disabled={!purchasable}
            onClick={addToCart}>

            {added ? <Check size={17} /> : <ShoppingBag size={17} />}
          </IconButton>
          <QuickView
            product={product}
            trigger={
            <IconButton label="Quick view">
                <Search size={17} />
              </IconButton>
            } />
          <IconButton
            active={compared}
            label="Add to compare"
            className="hidden sm:flex"
            onClick={() => compare.toggle(product.slug)}>

            <GitCompareArrows size={17} />
          </IconButton>
        </div>

        {!purchasable &&
        <div className="absolute inset-x-0 bottom-0 bg-charcoal/80 py-1 text-center text-[11px] font-semibold uppercase tracking-wider text-white">
            Out of Stock
          </div>
        }
      </div>

      {/* Amazon-style details: name, rating (only when there are real
          reviews), a deal tag from admin badges, big price with M.R.P. and
          % off, and the delivery line. */}
      <div className="flex flex-1 flex-col pt-3">
        <h3 className="line-clamp-2 text-sm font-medium leading-snug text-charcoal sm:text-[15px]">
          <Link
            href={`/products/${product.slug}`}
            className="transition-colors hover:text-brand">

            {product.name}
          </Link>
        </h3>

        {Number(product.reviews) > 0 &&
        <Rating value={product.rating} reviews={product.reviews} size={13} className="mt-1.5 [&_span]:text-xs" />
        }

        {tag &&
        <span className="mt-2 w-fit rounded-sm bg-red-700 px-2 py-0.5 text-[11px] font-semibold text-white">
            {tag}
          </span>
        }

        <div className="mt-2 flex items-start text-charcoal">
          <span className="mt-0.5 text-xs font-medium sm:text-sm">₹</span>
          <span className="text-xl font-medium leading-none tabular-nums sm:text-2xl">
            {Number(product.price).toLocaleString("en-IN")}
          </span>
        </div>
        {discount > 0 &&
        <p className="mt-1 text-xs text-muted">
            M.R.P: <span className="line-through tabular-nums">{formatPrice(product.mrp)}</span>
            <span className="ml-1 font-medium text-charcoal">({discount}% off)</span>
          </p>
        }
        <p className="mt-1.5 text-xs text-warmbrown">
          {purchasable ?
          <><span className="font-semibold text-charcoal">FREE Delivery</span> across India</> :
          <span className="font-medium text-brand">Currently out of stock</span>}
        </p>
      </div>
    </div>);

}

// Memoised: when the shopper types in the products search, the parent re-renders
// on every keystroke — without this, all visible cards (each with an optimised
// image + several icons) re-render too, which is what made typing feel frozen.
export const ProductCard = React.memo(ProductCardBase);

function IconButton({
  children,
  label,
  active,
  disabled,
  className,
  onClick,
  ...props

}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      {...props}
      className={cn(
        "flex h-8 w-8 items-center justify-center rounded-full shadow-soft transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 sm:h-10 sm:w-10",
        active ?
        "bg-brand text-white" :
        "bg-white text-charcoal hover:bg-brand hover:text-white",
        className
      )}>

      {children}
    </button>);

}
