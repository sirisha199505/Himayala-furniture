import { cn } from "@/lib/utils";

// The title block every admin screen opens with. It was hand-rolled on each
// page, which is how the sizes and spacing drifted apart; keeping it here makes
// them consistent by construction.
//
// Two deliberate choices:
//  - the heading steps down on small screens, where text-3xl ate most of a
//    phone's first viewport before any content appeared;
//  - the description is capped at a readable measure, because some of them run
//    several sentences and stretched the full width of a desktop table.
export function PageHeading({ title, description, actions, className }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between",
        className
      )}>

      <div className="min-w-0">
        <h1 className="font-display text-2xl font-bold leading-tight text-charcoal sm:text-3xl">
          {title}
        </h1>
        {description &&
        <p className="mt-1 max-w-2xl text-sm leading-relaxed text-warmbrown/70">
            {description}
          </p>
        }
      </div>

      {actions &&
      <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>
      }
    </div>);

}
