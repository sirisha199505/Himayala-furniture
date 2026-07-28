import { Star, Quote as QuoteIcon } from "lucide-react";
import { getTestimonials } from "@/lib/catalog";
import { Container } from "@/components/layout/container";
import { PageHeader } from "@/components/layout/page-header";
import { TestimonialForm } from "@/components/testimonials/testimonial-form";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbLd } from "@/lib/seo";
import { seoMeta } from "@/lib/seo-data";

// Title and description are overridable from Admin → SEO Management. The copy
// below is the fallback used when no entry exists for this page.
export async function generateMetadata() {
  return seoMeta("/testimonials", {
    title: "Customer Testimonials",
    description:
    "Read what customers across India say about Himalayan Furniture Mart — and share your own experience with our furniture, delivery and installation."
  });
}

export const revalidate = 30;

export default async function TestimonialsPage() {
  const testimonials = await getTestimonials();

  return (
    <>
      <JsonLd
        data={breadcrumbLd([
        { name: "Home", url: "/" },
        { name: "Testimonials", url: "/testimonials" }]
        )} />

      <PageHeader
        eyebrow="Customer Testimonials"
        title="Stories from our happy homes"
        description="Real words from the families and businesses we've furnished — and a place to add yours."
        crumbs={[
        { name: "Home", href: "/" },
        { name: "Testimonials", href: "/testimonials" }]
        } />

      <Container className="py-14">
        <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr] lg:gap-14">
          {/* Published testimonials */}
          <div>
            {testimonials.length ?
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {testimonials.map((t) =>
              <li
                key={t.id}
                className="flex flex-col rounded-3xl border border-border bg-surface p-6">

                    <QuoteIcon
                  size={28}
                  className="mb-3 text-bronze/40"
                  strokeWidth={1.5} />

                    <div className="mb-3 flex gap-1">
                      {Array.from({ length: Number(t.rating) || 0 }).map((_, i) =>
                  <Star key={i} size={15} className="fill-bronze text-bronze" />
                  )}
                    </div>
                    <p className="flex-1 text-pretty leading-relaxed text-charcoal">
                      “{t.quote}”
                    </p>
                    <footer className="mt-5 flex items-center gap-3 border-t border-border pt-4">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full gradient-bronze text-sm font-semibold text-white">
                        {String(t.name || "?").charAt(0)}
                      </span>
                      <div>
                        <div className="font-semibold text-charcoal">{t.name}</div>
                        <div className="text-sm text-muted">
                          {[t.role, t.location].filter(Boolean).join(" · ")}
                        </div>
                      </div>
                    </footer>
                  </li>
              )}
              </ul> :

            <p className="rounded-3xl border border-dashed border-border p-10 text-center text-muted">
                No testimonials yet — yours could be the first.
              </p>
            }
          </div>

          {/* Write one. Sticky on desktop so it stays reachable while reading. */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <TestimonialForm />
          </div>
        </div>
      </Container>
    </>);

}
