// ---------------------------------------------------------------------------
// Admin-managed page SEO.
//
// Reads the rows saved under Admin → SEO Management and merges them over each
// page's built-in copy, so the title and description that appear in search
// results can be edited without a deploy.
//
// ⚠️ This module must NEVER be marked "use client", and must only import from
// `api-shared` — not `@/lib/api`. A Server Component that calls a helper
// imported from a client module receives a client *reference* that throws at
// render time; here that would silently drop every page back to its fallback
// copy, which is exactly the failure that hid for nine days in the storefront.
// ---------------------------------------------------------------------------

import { API_BASE } from "@/lib/api-shared";
import { pageMeta } from "@/lib/seo";

// Matches the storefront's other public reads: admin edits appear within ~30s.
const REVALIDATE = 30;
// The API can be cold (Render free tier sleeps). Metadata is not worth stalling
// a render for, though — the page has perfectly good fallback copy, so give up
// well before the catalog fetch would.
const TIMEOUT = 6000;

// One request serves every page: the payload is a handful of rows, and Next
// dedupes and caches by URL, so this is fetched once per revalidate window
// rather than once per page.
async function fetchSeoEntries() {
  try {
    const res = await fetch(`${API_BASE}/public/seo`, {
      next: { revalidate: REVALIDATE },
      signal: AbortSignal.timeout(TIMEOUT)
    });
    if (!res.ok) return [];
    const json = await res.json();
    return Array.isArray(json?.data) ? json.data : [];
  } catch {
    // Never let a metadata lookup break a page render. No entry = fallback copy.
    return [];
  }
}

export async function getSeoEntry(path) {
  const entries = await fetchSeoEntries();
  return entries.find((e) => e?.path === path) ?? null;
}

/**
 * Page metadata with the admin's override applied on top of the page's own copy.
 *
 * The fallback is what ships in the source file, so an empty table, a missing
 * row, a blank field or an unreachable API all land on today's wording rather
 * than a blank <title> — a page with no title is far worse for search than one
 * that can't be edited.
 *
 *   export async function generateMetadata() {
 *     return seoMeta("/gallery", { title: "Gallery", description: "…" });
 *   }
 */
export async function seoMeta(path, fallback) {
  const entry = await getSeoEntry(path);
  const title = entry?.title?.trim();

  return pageMeta({
    ...fallback,
    path,
    // An admin-set title is used verbatim; the built-in fallback keeps the
    // "<title> | <site>" composition the site has always used.
    title: title || fallback.title,
    exactTitle: !!title,
    description: entry?.description?.trim() || fallback.description,
    image: entry?.og_image?.trim() || fallback.image
  });
}
