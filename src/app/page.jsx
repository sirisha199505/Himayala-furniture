import { HeroCarousel } from "@/components/home/hero-carousel";
import { TrustBar } from "@/components/home/trust-bar";
import { CategoryGrid } from "@/components/home/category-grid";
import { FeaturedCollections } from "@/components/home/featured-collections";
import { WhyUs } from "@/components/home/why-us";
import { PromiseBanner } from "@/components/home/promise-banner";
import { BestSellers } from "@/components/home/best-sellers";
import { GalleryPreview } from "@/components/home/gallery-preview";
import { Inspiration } from "@/components/home/inspiration";
import { Testimonials } from "@/components/home/testimonials";
import { FaqPreview } from "@/components/home/faq-preview";
import { FinalCta } from "@/components/home/final-cta";
import { JsonLd } from "@/components/seo/json-ld";
import { faqLd } from "@/lib/seo";
import { getFaqs } from "@/lib/catalog";

// Live FAQ data feeds the homepage structured data, so admin edits are what
// Google sees too. `revalidate` matches the rest of the storefront.
export const revalidate = 30;

export default async function HomePage() {
  const faqs = await getFaqs();
  return (
    <>
      <JsonLd data={faqLd(faqs.slice(0, 5))} />
      <HeroCarousel />
      <TrustBar />
      <CategoryGrid />
      <FeaturedCollections />
      <WhyUs />
      <PromiseBanner />
      <BestSellers />
      <GalleryPreview />
      <Inspiration />
      <Testimonials />
      <FaqPreview />
      <FinalCta />
    </>);

}
