import { SITE } from "@/lib/site";
import { getProducts } from "@/lib/catalog";

export default async function sitemap() {
  const base = SITE.url;
  const now = new Date();
  const products = await getProducts();

  const staticPages = ["", "/products", "/faq", "/contact"].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: path === "" ? 1 : 0.8
  }));

  const productPages = products.map((p) => ({
    url: `${base}/products/${p.slug}`,
    lastModified: now,
    changeFrequency: "monthly",
    priority: 0.6
  }));

  return [...staticPages, ...productPages];
}
