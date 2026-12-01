import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { getCategories, getProducts } from "@/lib/catalog";
import { Container } from "@/components/layout/container";
import { SectionHeading } from "@/components/layout/section-heading";
import { Stagger, StaggerItem } from "@/components/motion/reveal";

export async function CategoryGrid() {
  const [allCategories, products] = await Promise.all([getCategories(), getProducts()]);
  // Count real products per category; the stored `count` field is unreliable.
  const counts = {};
  for (const p of products) counts[p.category] = (counts[p.category] || 0) + 1;
  // Only surface categories that actually have products.
  const categories = allCategories.filter((c) => (counts[c.slug] ?? 0) > 0);
  return (
    <section className="py-10 sm:py-14">
      <Container>
        <SectionHeading
          eyebrow="Shop by Category"
          title="Furniture for every room"
          description="From statement sofas to bespoke wardrobes, explore curated categories crafted for beautiful living." />
        

        <Stagger className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
          {categories.map((cat, i) =>
          <StaggerItem
            key={cat.slug}
            className="">
            
              <Link
              href={`/products?category=${cat.slug}`}
              className="group relative block aspect-[4/5] overflow-hidden rounded-xl">
              
                <Image
                src={cat.image}
                alt={cat.name}
                quality={90}
                fill
                sizes="(max-width: 768px) 50vw, 20vw"
                className="object-cover transition-transform duration-[1.1s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-110" />
              
                <div className="absolute inset-0 gradient-overlay" />
                <div className="absolute inset-x-0 bottom-0 p-3 sm:p-4">
                  <p className="text-[0.65rem] font-semibold uppercase tracking-wider text-bronze">
                    {counts[cat.slug] > 0 ? `${counts[cat.slug]} pieces` : "Made to order"}
                  </p>
                  <h3 className="mt-0.5 flex items-center justify-between font-display text-base font-semibold text-white sm:text-lg">
                    {cat.name}
                    <ArrowUpRight
                    size={18}
                    className="translate-y-1 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100" />
                  
                  </h3>
                </div>
              </Link>
            </StaggerItem>
          )}
        </Stagger>
      </Container>
    </section>);

}
