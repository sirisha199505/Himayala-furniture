import { HeroCarousel } from "@/components/home/hero-carousel";
import { TrustBar } from "@/components/home/trust-bar";
import { ComboShowcase } from "@/components/home/combo-showcase";
import { CategoryGrid } from "@/components/home/category-grid";
import { BedTypes } from "@/components/home/bed-types";
import { WhyUs } from "@/components/home/why-us";
import { BestSellers } from "@/components/home/best-sellers";
import { Testimonials } from "@/components/home/testimonials";
import { FaqPreview } from "@/components/home/faq-preview";
import { FinalCta } from "@/components/home/final-cta";
import { JsonLd } from "@/components/seo/json-ld";
import { faqLd, pageMeta } from "@/lib/seo";
import { getSeoEntry } from "@/lib/seo-data";
import { getFaqs, getTestimonials } from "@/lib/catalog";

// The homepage has no built-in title of its own — the root layout builds one
// from the store name and tagline in Settings. So only override when there is
// actually an entry for "/", and return nothing otherwise so the layout's
// title stands rather than being replaced by a weaker duplicate.
export async function generateMetadata() {
  const entry = await getSeoEntry("/");
  if (!entry?.title?.trim()) return {};

  return pageMeta({
    path: "/",
    title: entry.title.trim(),
    exactTitle: true,
    description: entry.description?.trim() || undefined,
    image: entry.og_image?.trim() || undefined
  });
}

// Live FAQ data feeds the homepage structured data, so admin edits are what
// Google sees too. `revalidate` matches the rest of the storefront.
export const revalidate = 30;

export default async function HomePage() {
  const [faqs, testimonials] = await Promise.all([getFaqs(), getTestimonials()]);
  return (
    <>
      <JsonLd data={faqLd(faqs.slice(0, 5))} />
      <h1 className="sr-only">Himalayan Furniture Mart — beds, wardrobes, sofas, combo sets and office chairs online</h1>
      <HeroCarousel />
      <ComboShowcase />
      <TrustBar />
      <CategoryGrid />
      <BestSellers />
      <BedTypes />
      <WhyUs />
      <Testimonials items={testimonials} />
      <FaqPreview />
      <FinalCta />
    </>);

}
