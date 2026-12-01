import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
import { BED_TYPES, bedTypeHref } from "@/data/bed-types";
import { getProducts } from "@/lib/catalog";
import { countFor } from "@/lib/site";

// Only materials that some bed actually has — set a bed's Materials to
// "Plywood", "Teak Wood" or "Engineered Wood" in admin and its card appears.
export async function BedTypes() {
  const products = await getProducts();
  const types = BED_TYPES.filter((t) => countFor(products, bedTypeHref(t)) > 0);
  if (types.length === 0) return null;

  return (
    <section className="py-10 sm:py-14">
      <Container>
        <SectionHeading
          eyebrow="Beds"
          title="Choose your bed by material"
          description="Three constructions, one promise of quality — pick what suits your home and budget." />

        <div className={`mt-6 grid grid-cols-1 gap-4 sm:mt-8 sm:grid-cols-2 ${types.length === 3 ? "lg:grid-cols-3" : ""}`}>
          {types.map((t) =>
          <Link
            key={t.material}
            href={bedTypeHref(t)}
            className="group overflow-hidden rounded-2xl border border-border bg-surface transition-shadow hover:shadow-elevated">

              <div className="relative aspect-[4/3] overflow-hidden">
                <Image
                src={t.image}
                alt={t.name}
                quality={90}
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                className="object-cover transition-transform duration-700 group-hover:scale-105" />

              </div>
              <div className="p-4">
                <h3 className="font-display text-lg font-semibold text-charcoal">{t.name}</h3>
                <p className="mt-1 text-sm text-warmbrown/75">{t.blurb}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand">
                  Shop now <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          )}
        </div>
      </Container>
    </section>);

}
