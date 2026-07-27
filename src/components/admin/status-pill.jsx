import { cn } from "@/lib/utils";

// A status chip for admin tables.
//
// inline-flex + whitespace-nowrap matter: as a plain inline <span>, a
// two-word label like "Payment failed" breaks across lines inside its own
// padding, so the pill renders as two ragged stacked blocks and the column
// stops lining up. Keeping it one unbroken box lets the table size the column
// to the widest label instead.
export function StatusPill({ children, className }) {
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold",
        className ?? "bg-beige text-warmbrown"
      )}>
      {children}
    </span>);

}
