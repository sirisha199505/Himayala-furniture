import { Suspense } from "react";

import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { ProductsExplorer } from "@/components/product/products-explorer";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbLd } from "@/lib/seo";
import { seoMeta } from "@/lib/seo-data";

// Title and description are overridable from Admin → SEO Management. The
// copy below is the fallback used when no entry exists for this page.
export async function generateMetadata() {
  return seoMeta("/products", {
    title: "Shop All Furniture",
    description:
    "Browse premium furniture from Himalayan Furniture Mart — sofas, beds, dining sets, office furniture, wardrobes, TV units and more. Filter by category, price, material and colour."
  });
}

export default function ProductsPage() {
  return (
    <>
      <JsonLd
        data={breadcrumbLd([
        { name: "Home", url: "/" },
        { name: "Shop", url: "/products" }]
        )} />
      
      <PageHeader
        eyebrow="Shop"
        title="All Furniture"
        description="Explore our full range of premium, handcrafted furniture — designed for beautiful living and built to last."
        crumbs={[
        { name: "Home", href: "/" },
        { name: "Shop", href: "/products" }]
        } />
      
      <Container className="py-6 sm:py-8">
        <Suspense fallback={<div className="py-20 text-center text-muted">Loading products…</div>}>
          <ProductsExplorer />
        </Suspense>
      </Container>
    </>);

}
