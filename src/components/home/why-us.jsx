import { Gem, Hammer, Ruler, BadgeIndianRupee, Wrench, ShieldCheck, Truck, Sparkles } from "lucide-react";
import { whyPoints, stats } from "@/data/why";

const ICONS = { Gem, Hammer, Ruler, BadgeIndianRupee, Wrench, ShieldCheck, Truck };
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
import { Reveal, Stagger, StaggerItem } from "@/components/motion/reveal";

export function WhyUs() {
  return (
    <section className="py-10 sm:py-14">
      <Container>
        <SectionHeading
          eyebrow="Why Himalayan Furniture Mart"
          title="Affordable luxury, built to last"
          description="High quality, Best Price, no compromise — the promise behind every piece we craft." />
        

        <Stagger className="mt-6 grid grid-cols-1 gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
          {whyPoints.map((p) => {
            const Icon = ICONS[p.icon] ?? Sparkles;
            return (
              <StaggerItem key={p.title}>
                <div className="group h-full rounded-2xl border border-border bg-surface p-5 transition-all duration-300 hover:-translate-y-1 hover:border-brand/30 hover:shadow-soft">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand transition-colors group-hover:bg-brand group-hover:text-white">
                    <Icon size={24} />
                  </span>
                  <h3 className="mt-3 font-display text-lg font-semibold text-charcoal">
                    {p.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-warmbrown/80">
                    {p.description}
                  </p>
                </div>
              </StaggerItem>);

          })}
        </Stagger>

        {/* Stats */}
        <Reveal>
          <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl sm:mt-8 bg-border lg:grid-cols-4">
            {stats.map((s) =>
            <div key={s.label} className="bg-charcoal px-4 py-5 text-center sm:py-6">
                <div className="font-display text-2xl font-bold text-white sm:text-3xl">
                  {s.value}
                </div>
                <div className="mt-1 text-sm text-white/60">{s.label}</div>
              </div>
            )}
          </div>
        </Reveal>
      </Container>
    </section>);

}
