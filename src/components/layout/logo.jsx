import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

// The HFM roundel plus the store name. `dark` is for dark backgrounds.
export function Logo({ className, dark = false }) {
  return (
    <Link
      href="/"
      aria-label="Himalayan Furniture Mart — Home"
      className={cn("flex min-w-0 items-center gap-2 leading-none sm:gap-2.5", className)}>

      <Image
        src="/images/logo.png"
        alt=""
        width={48}
        height={48}
        priority
        className="h-9 w-9 shrink-0 sm:h-12 sm:w-12" />

      <span className="flex flex-col">
        <span className={cn("whitespace-nowrap font-display text-[15px] font-bold tracking-tight sm:text-xl", dark ? "text-white" : "text-charcoal")}>
          Himalayan Furniture
        </span>
        <span
          className={cn(
            "mt-1 text-[0.6rem] font-semibold uppercase tracking-[0.42em]",
            dark ? "text-white/60" : "text-warmbrown/70"
          )}>

          Mart
        </span>
      </span>
    </Link>);

}
