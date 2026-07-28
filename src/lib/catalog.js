// ---------------------------------------------------------------------------
// Storefront catalog data layer. Reads products/categories from the backend
// public API (so admin edits show up), converting snake_case -> camelCase, and
// FALLS BACK to the static src/data files if the API errors or is empty — so
// the site never breaks (during build, migration, or an API outage).
//
// Server components import these async getters directly. Client components use
// the CatalogProvider (which fetches the product list once) instead.
// ---------------------------------------------------------------------------

// ⚠️ Import from `api-shared`, never `@/lib/api` — that file is "use client",
// and a Server Component calling a helper imported from it gets a client
// reference that throws, which fetchPublic()'s catch turns into a silent
// static-data fallback (i.e. admin edits stop appearing on the storefront).
import { API_BASE, toCamel } from "@/lib/api-shared";
import {
  products as STATIC_PRODUCTS } from
"@/data/products";
import { categories as STATIC_CATEGORIES } from "@/data/categories";
import { blogPosts as STATIC_BLOGS } from "@/data/blog";
import { caseStudies as STATIC_CASE_STUDIES } from "@/data/caseStudies";
import { stories as STATIC_STORIES } from "@/data/stories";
import { galleryItems as STATIC_GALLERY } from "@/data/gallery";
import { faqs as STATIC_FAQS } from "@/data/faqs";
import { locations as STATIC_LOCATIONS } from "@/data/locations";
import { collections as STATIC_COLLECTIONS } from "@/data/collections";
import { testimonials as STATIC_TESTIMONIALS } from "@/data/testimonials";

const REVALIDATE = 30; // seconds — admin edits appear on the storefront within ~30s

// How long to wait on the API before falling back to the static catalog.
// Sized so a sleeping host (e.g. Render free tier) has time to cold-start
// rather than us silently serving stale static data (which 404s new products).
const DEFAULT_TIMEOUT = 15000;
// Detail-by-slug lookups get extra headroom: here the fallback is a 404, so it's
// worth waiting out a cold start rather than declaring a real product missing.
const DETAIL_TIMEOUT = 25000;

async function fetchPublic(path, fallback, { timeout = DEFAULT_TIMEOUT } = {}) {
  try {
    const res = await fetch(`${API_BASE}/public/${path}`, {
      // NOTE: do NOT use `cache: "no-store"` here — these detail routes export
      // `revalidate = 30`, and mixing no-store with a static revalidate crashes
      // the route at render time (500 on every product/collection/blog page).
      next: { revalidate: REVALIDATE },
      // Fail fast (don't hang the build/render) if the API is slow/unreachable
      // — we fall back to the static catalog in that case.
      signal: AbortSignal.timeout(timeout)
    });
    if (!res.ok) return warnFallback(path, fallback, `HTTP ${res.status}`);
    const json = await res.json();
    const data = json?.data;
    if (data == null || Array.isArray(data) && data.length === 0) {
      return warnFallback(path, fallback, "empty response");
    }
    return toCamel(data);
  } catch (err) {
    return warnFallback(path, fallback, err?.message || String(err));
  }
}

// Falling back to `src/data/*` means the storefront is serving content the admin
// console can no longer change, so make it loud in the server logs instead of
// failing silently — a silent fallback hid a render-time bug for over a week.
function warnFallback(path, fallback, reason) {
  console.warn(`[catalog] /public/${path} unavailable (${reason}) — serving static fallback`);
  return fallback;
}

// --- Products ---------------------------------------------------------------
// The DB serializes numeric columns like `rating` (a BigDecimal) as STRINGS.
// Coerce them back to numbers so the UI (e.g. rating.toFixed) works and matches
// the static data shape. Idempotent for already-numeric static data.
const toNum = (v) => v == null || v === "" ? v : Number(v);
export function normalizeProduct(p) {
  if (!p) return p;
  return {
    ...p,
    price: toNum(p.price),
    mrp: toNum(p.mrp),
    rating: toNum(p.rating),
    reviews: toNum(p.reviews),
    weight: toNum(p.weight),
    stock: toNum(p.stock)
  };
}

export async function getProducts() {
  const list = await fetchPublic("products", STATIC_PRODUCTS);
  return list.map(normalizeProduct);
}

export async function getProduct(slug) {
  const data = await fetchPublic(`products/slug/${encodeURIComponent(slug)}`, null, {
    timeout: DETAIL_TIMEOUT
  });
  if (data) return normalizeProduct(data);
  // The by-slug endpoint missed — fall back to the full list (covers timing /
  // caching hiccups for freshly-added products) before the static catalogue.
  const all = await getProducts();
  const found =
  all.find((p) => p.slug === slug) ||
  STATIC_PRODUCTS.find((p) => p.slug === slug);
  return found ? normalizeProduct(found) : null;
}

export async function getCategories() {
  return fetchPublic("categories", STATIC_CATEGORIES);
}

// --- Editorial content ------------------------------------------------------
async function getBySlug(list, slug, fallbackList) {
  const data = await fetchPublic(`${list}/slug/${encodeURIComponent(slug)}`, null, {
    timeout: DETAIL_TIMEOUT
  });
  return data || fallbackList.find((x) => x.slug === slug) || null;
}

export const getBlogs = () => fetchPublic("blogs", STATIC_BLOGS);
export const getBlog = (slug) => getBySlug("blogs", slug, STATIC_BLOGS);

export const getCaseStudies = () => fetchPublic("case-studies", STATIC_CASE_STUDIES);
export const getCaseStudy = (slug) => getBySlug("case-studies", slug, STATIC_CASE_STUDIES);

export const getStories = () => fetchPublic("stories", STATIC_STORIES);
export const getStory = (slug) => getBySlug("stories", slug, STATIC_STORIES);

export const getGallery = () => fetchPublic("gallery", STATIC_GALLERY);
export const getFaqs = () => fetchPublic("faqs", STATIC_FAQS);
export const getLocations = () => fetchPublic("locations", STATIC_LOCATIONS);
export const getCollections = () => fetchPublic("collections", STATIC_COLLECTIONS);
// Approved testimonials only — the API filters out anything still awaiting
// moderation, so nothing unreviewed can reach the storefront.
export const getTestimonials = () => fetchPublic("testimonials", STATIC_TESTIMONIALS);
export const getCollection = (slug) =>
getBySlug("collections", slug, STATIC_COLLECTIONS);

// --- Derived helpers (mirror the old module-level exports in products.js) ----
export const bestSellersOf = (products) => products.filter((p) => p.bestSeller);

export const productsInCategory = (products, slug) =>
products.filter((p) => p.category === slug);

export function materialsOf(products) {
  return Array.from(new Set(products.flatMap((p) => p.materials || []))).sort();
}

export function colorsOf(products) {
  const map = new Map();
  products.forEach((p) => (p.colors || []).forEach((c) => map.set(c.name, c)));
  return Array.from(map.values());
}

export function priceRangeOf(products) {
  const prices = products.map((p) => p.price || 0);
  return { min: 0, max: prices.length ? Math.max(...prices) : 0 };
}
