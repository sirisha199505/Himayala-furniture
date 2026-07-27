
import { getGallery } from "@/lib/catalog";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { MasonryGallery } from "@/components/gallery/masonry-gallery";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbLd } from "@/lib/seo";
import { seoMeta } from "@/lib/seo-data";

// Title and description are overridable from Admin → SEO Management. The
// copy below is the fallback used when no entry exists for this page.
export async function generateMetadata() {
  return seoMeta("/gallery", {
    title: "Gallery",
    description:
    "Explore real homes and projects furnished by Himalayan Furniture Mart — living rooms, bedrooms, dining spaces and offices across India."
  });
}

export const revalidate = 30;

export default async function GalleryPage() {
  const galleryItems = await getGallery();
  // Build canonical category buttons: drop blanks and collapse values that
  // differ only by case/whitespace to a single label (keeping first spelling).
  const catByKey = new Map();
  for (const g of galleryItems) {
    const label = g.category?.toString().trim();
    if (label && !catByKey.has(label.toLowerCase())) {
      catByKey.set(label.toLowerCase(), label);
    }
  }
  const galleryCategories = ["All", ...catByKey.values()];
  return (
    <>
      <JsonLd
        data={breadcrumbLd([
        { name: "Home", url: "/" },
        { name: "Gallery", url: "/gallery" }]
        )} />
      
      <PageHeader
        eyebrow="Customer Gallery"
        title="Spaces we've transformed"
        description="A curated look at real projects across India — from compact apartments to grand villas and modern offices."
        crumbs={[
        { name: "Home", href: "/" },
        { name: "Gallery", href: "/gallery" }]
        } />
      
      <Container className="py-14">
        <MasonryGallery
          items={galleryItems}
          showFilter
          categories={galleryCategories} />
        
      </Container>
    </>);

}
