
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  Truck,
  ShieldCheck,
  Wrench,
  Ruler,
  Check } from
"lucide-react";
import { getProduct, getProducts, getCategories } from "@/lib/catalog";
import { formatPrice } from "@/lib/utils";
import { Container } from "@/components/layout/container";
import { Breadcrumbs } from "@/components/layout/page-header";
import { SectionHeading } from "@/components/layout/section-heading";
import { Badge } from "@/components/ui/badge";
import { Rating } from "@/components/ui/rating";
import { ProductGallery } from "@/components/product/product-gallery";
import { ProductMediaProvider } from "@/components/product/product-media";
import { FinishSelector } from "@/components/product/finish-selector";
import { ProductActions } from "@/components/product/product-actions";
import { ProductSlider } from "@/components/product/product-slider";
import { BuyActions } from "@/components/product/buy-actions";
import { JsonLd } from "@/components/seo/json-ld";
import { productLd, breadcrumbLd, pageMeta } from "@/lib/seo";

// Render product pages on demand (ISR) rather than all at build time — the
// catalog is DB-driven and can be large, and building every page against the
// API is slow/fragile. Pages are generated on first request and cached, then
// revalidated. generateStaticParams intentionally returns [] (pre-render none).
export async function generateStaticParams() {
  return [];
}

export const dynamicParams = true;
export const revalidate = 30;
export const maxDuration = 30; // allow the API cold-start wait in catalog.js (Vercel default is 10s)

export async function generateMetadata({
  params

}) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Product not found" };
  return pageMeta({
    title: product.name,
    description: product.shortDescription,
    path: `/products/${product.slug}`,
    image: product.images?.[0]
  });
}

export default async function ProductPage({
  params

}) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const categories = await getCategories();
  const category = categories.find((c) => c.slug === product.category);
  const all = await getProducts();
  const related = all.
  filter((p) => p.category === product.category && p.slug !== product.slug).
  slice(0, 8);
  const filler = all.filter((p) => p.slug !== product.slug).slice(0, 8);
  const relatedList = (related.length >= 4 ? related : filler).slice(0, 8);

  const discount =
  product.mrp && product.mrp > product.price ?
  Math.round((product.mrp - product.price) / product.mrp * 100) :
  0;

  return (
    <>
      <JsonLd
        data={[
        productLd(product),
        breadcrumbLd([
        { name: "Home", url: "/" },
        { name: "Shop", url: "/products" },
        { name: category?.name ?? "", url: `/products?category=${product.category}` },
        { name: product.name, url: `/products/${product.slug}` }]
        )]
        } />
      

      <Container className="py-4">
        <Breadcrumbs
          items={[
          { name: "Home", href: "/" },
          { name: "Shop", href: "/products" },
          {
            name: category?.name ?? "Category",
            href: `/products?category=${product.category}`
          },
          { name: product.name, href: `/products/${product.slug}` }]
          } />
        
      </Container>

      <Container className="pb-10 sm:pb-12">
        <ProductMediaProvider>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-10">
          {/* Gallery */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <ProductGallery images={product.images} name={product.name} />
          </div>

          {/* Info */}
          <div>
            <div className="mb-3 flex flex-wrap gap-2">
              {product.badges?.map((b) =>
              <Badge key={b} variant={b === "New" ? "dark" : "brand"}>
                  {b}
                </Badge>
              )}
              {category &&
              <Link href={`/products?category=${product.category}`}>
                  <Badge variant="soft">{category.name}</Badge>
                </Link>
              }
            </div>

            <h1 className="font-display text-2xl font-bold leading-tight text-charcoal sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-3">
              <Rating value={product.rating} reviews={product.reviews} size={16} />
            </div>

            <div className="mt-5 flex flex-wrap items-end gap-3">
              <span className="font-sans text-3xl font-bold text-charcoal tabular-nums">
                {formatPrice(product.price)}
              </span>
              {discount > 0 &&
              <>
                  <span className="pb-1 text-lg text-muted line-through">
                    {formatPrice(product.mrp)}
                  </span>
                  <Badge variant="gold" className="mb-1.5">
                    Save {discount}%
                  </Badge>
                </>
              }
            </div>
            <p className="mt-1 text-sm text-muted">
              Inclusive of all taxes · Free installation
            </p>

            <p className="mt-5 text-pretty leading-relaxed text-warmbrown/85">
              {product.description}
            </p>

            {/* Colours */}
            <FinishSelector colors={product.colors} />

            {/* Quick specs */}
            <dl className="mt-6 grid grid-cols-2 gap-3">
              <QuickSpec
                icon={<Ruler size={18} />}
                label="Dimensions"
                value={
                product.dimensions?.width ?
                `${product.dimensions.width}×${product.dimensions.depth}×${product.dimensions.height} cm` :
                "Made to order"
                } />

              <QuickSpec
                icon={<ShieldCheck size={18} />}
                label="Warranty"
                value={product.warranty || "Standard warranty"} />
              
            </dl>

            {/* CTAs */}
            <div className="mt-5 space-y-3">
              <BuyActions
                slug={product.slug}
                price={product.price}
                inStock={product.inStock !== false} />

              <ProductActions slug={product.slug} />
            </div>

            {/* Trust row */}
            <div className="mt-5 grid grid-cols-3 gap-2 rounded-2xl border border-border bg-surface p-4 text-center">
              <Trust icon={<Truck size={20} />} label="Free Delivery" />
              <Trust icon={<Wrench size={20} />} label="Expert Install" />
              <Trust icon={<ShieldCheck size={20} />} label="Warranty" />
            </div>
          </div>
        </div>
        </ProductMediaProvider>

        {/* Detail sections */}
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3 lg:gap-8">
          <div className="lg:col-span-2">
            <h2 className="font-display text-2xl font-semibold text-charcoal">
              Specifications
            </h2>
            <dl className="mt-5 divide-y divide-border rounded-2xl border border-border bg-surface">
              {specRows(product, category).map((s) =>
              <div
                key={s.label}
                className="flex justify-between gap-4 px-5 py-3.5 text-sm">

                  <dt className="text-muted">{s.label}</dt>
                  <dd className="text-right font-medium text-charcoal">
                    {s.value}
                  </dd>
                </div>
              )}
            </dl>

            <div className="mt-6 rounded-2xl border border-border bg-surface p-5">
              <h3 className="font-semibold text-charcoal">Care &amp; Maintenance</h3>
              <ul className="mt-3 grid gap-2.5 text-sm text-warmbrown/85 sm:grid-cols-2">
                {CARE_TIPS.map((tip) =>
                <li key={tip} className="flex gap-2">
                    <Check size={16} className="mt-0.5 shrink-0 text-brand" />
                    {tip}
                  </li>
                )}
              </ul>
            </div>
          </div>

          <div className="space-y-4">
            <InfoCard
              icon={<Truck size={20} />}
              title="Delivery Information"
              points={[
              "Free doorstep delivery on most items",
              "Dispatched in 5–10 business days",
              "Live tracking & scheduled slot"]
              } />
            
            <InfoCard
              icon={<Wrench size={20} />}
              title="Installation"
              points={[
              "Expert assembly included",
              "Levelled & positioned for you",
              "All packaging removed"]
              } />
            
            <InfoCard
              icon={<ShieldCheck size={20} />}
              title="Warranty"
              points={[
              product.warranty,
              "Covers manufacturing defects",
              "Responsive after-sales support"]
              } />
            
          </div>
        </div>
      </Container>

      {/* Related */}
      <section className="bg-beige/60 py-10 sm:py-12">
        <Container>
          <SectionHeading
            eyebrow="You may also like"
            title="Related Products"
            align="left"
            className="mb-6" />
          
          <ProductSlider products={relatedList} />
        </Container>
      </section>
    </>);

}

const CARE_TIPS = [
"Dust regularly with a soft, dry cloth",
"Wipe spills at once; avoid harsh cleaners",
"Keep away from direct sunlight and damp walls",
"Lift, don't drag, when moving it"];


// Specification rows: whatever the admin entered first, then details every
// product has (category, size, finishes, warranty …). A detail is skipped when
// its value is empty or an admin row already covers the same topic (matched by
// keyword, so "Primary Material" covers Materials).
function specRows(product, category) {
  const d = product.dimensions;
  const derived = [
  [/categor/, "Category", category?.name],
  [/dimension|size/, "Dimensions (W × D × H)", d?.width ? `${d.width} × ${d.depth} × ${d.height} cm` : "Contact us for sizes"],
  [/material/, "Materials", product.materials?.join(", ")],
  [/finish|colou?r/, "Available finishes", product.colors?.map((c) => c?.name).filter(Boolean).join(", ")],
  [/seat/, "Seating", product.seating],
  [/weight/, "Weight", product.weight && `${product.weight} kg`],
  [/warranty/, "Warranty", product.warranty || "Standard warranty"],
  [/availab|stock/, "Availability", product.inStock === false ? "Made to order" : "In stock"]];

  const rows = (product.specs ?? []).filter((s) => s?.label && s?.value);
  const labels = rows.map((s) => s.label.toLowerCase());
  for (const [topic, label, value] of derived) {
    if (value && !labels.some((l) => topic.test(l))) rows.push({ label, value });
  }
  return rows;
}

function QuickSpec({
  icon,
  label,
  value

}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-surface p-3">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand">
        {icon}
      </span>
      <span className="text-sm leading-tight">
        <span className="block text-muted">{label}</span>
        <span className="block font-semibold text-charcoal">{value}</span>
      </span>
    </div>);

}

function Trust({ icon, label }) {
  return (
    <div className="flex flex-col items-center gap-1.5 text-xs font-medium text-warmbrown">
      <span className="text-brand">{icon}</span>
      {label}
    </div>);

}

function InfoCard({
  icon,
  title,
  points

}) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-5">
      <h3 className="flex items-center gap-2.5 font-display text-lg font-semibold text-charcoal">
        <span className="text-brand">{icon}</span>
        {title}
      </h3>
      <ul className="mt-3 space-y-2">
        {points.map((p) =>
        <li key={p} className="flex items-start gap-2 text-sm text-warmbrown/85">
            <Check size={16} className="mt-0.5 shrink-0 text-success" />
            {p}
          </li>
        )}
      </ul>
    </div>);

}
