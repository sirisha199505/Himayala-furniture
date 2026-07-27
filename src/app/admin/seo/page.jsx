"use client";

import * as React from "react";
import { EntityManager } from "@/components/admin/entity-manager";
import { StatusPill } from "@/components/admin/status-pill";
import { useMounted } from "@/lib/use-mounted";
import { getSeoPages } from "@/lib/api";

// ---------------------------------------------------------------------------
// SEO Management.
//
// Controls the <title> and <meta description> for the site's fixed pages —
// what a searcher reads in Google before deciding whether to click.
//
// Page is a dropdown of real routes, not free text: the storefront looks an
// entry up by path, so a row for a page that doesn't exist ("Shop") could never
// take effect. Detail pages (a product, a blog post) aren't listed because they
// already take their title and description from the record itself.
//
// Google truncates around 60 characters of title and 160 of description. The
// counters below turn amber past that — the text still saves, it just stops
// being visible in the result.
// ---------------------------------------------------------------------------

const TITLE_LIMIT = 60;
const DESC_LIMIT = 160;

export default function AdminSeo() {
  const mounted = useMounted();
  const [pages, setPages] = React.useState([]);
  const [pagesError, setPagesError] = React.useState("");

  React.useEffect(() => {
    if (!mounted) return;
    getSeoPages().
    then(setPages).
    catch((e) => setPagesError(e?.message || "Couldn't load the page list"));
  }, [mounted]);

  if (!mounted) return null;

  const labelFor = (path) => pages.find((p) => p.path === path)?.label ?? path;

  return (
    <EntityManager
      entity="seo"
      title="SEO Management"
      singular="Page SEO"
      wide
      description="Set the title and description each page shows in Google search results."
      toolbar={
      pagesError ?
      <div className="rounded-xl border border-brand/30 bg-brand/5 px-4 py-3 text-sm text-brand">
            {pagesError}
          </div> :
      null
      }
      columns={[
      {
        key: "page",
        label: "Page",
        render: (r) =>
        <span className="flex flex-col">
              <span className="font-medium text-charcoal">{labelFor(r.path)}</span>
              <span className="text-xs text-muted">{r.path ?? "—"}</span>
            </span>

      },
      {
        key: "title",
        label: "Meta Title",
        render: (r) =>
        <span className="flex items-center gap-2">
              <span className="line-clamp-1 text-charcoal">{r.title || "—"}</span>
              <CountBadge value={r.title} limit={TITLE_LIMIT} />
            </span>

      },
      {
        key: "description",
        label: "Meta Description",
        render: (r) =>
        <span className="flex items-center gap-2">
              <span className="line-clamp-2 text-charcoal">{r.description || "—"}</span>
              <CountBadge value={r.description} limit={DESC_LIMIT} />
            </span>

      },
      {
        key: "active",
        label: "Live",
        render: (r) =>
        <StatusPill
          className={
          r.active === false ? "bg-beige text-warmbrown" : "bg-success/10 text-success"
          }>
              {r.active === false ? "Off" : "Live"}
            </StatusPill>

      }]
      }
      fields={[
      {
        name: "path",
        label: "Page",
        type: "select",
        required: true,
        placeholder: "Choose a page…",
        // Only fixed pages appear. One entry per page, so a page that already
        // has one is disabled rather than silently rejected on save.
        options: pages.map((p) => ({
          value: p.path,
          label: p.configured ? `${p.label} — already set up` : `${p.label}  (${p.path})`,
          disabled: p.configured
        })),
        hint: "Product, blog and case-study pages use their own title automatically."
      },
      {
        name: "active",
        label: "Live",
        type: "boolean",
        hint: "Set to No to fall back to the page's built-in wording."
      },
      {
        name: "title",
        label: `Meta Title (aim for under ${TITLE_LIMIT} characters)`,
        required: true,
        full: true,
        hint: "Shown as the clickable headline in Google. Used exactly as typed — include your brand name if you want it."
      },
      {
        name: "description",
        label: `Meta Description (aim for under ${DESC_LIMIT} characters)`,
        type: "textarea",
        full: true,
        hint: "The grey summary under the headline. Write it as a sales pitch — it's what earns the click."
      },
      {
        name: "ogImage",
        label: "Social Share Image URL",
        type: "image",
        full: true,
        hint: "Optional. The picture shown when this page is shared on WhatsApp, Facebook or LinkedIn. 1200×630 works best."
      },
      {
        name: "keywords",
        label: "Keywords (internal note only)",
        full: true,
        hint: "Google has ignored the keywords tag since 2009 — this is stored for your own reference and does not affect ranking."
      },
      {
        name: "preview",
        label: "Google preview",
        type: "custom",
        full: true,
        render: ({ values }) => <SerpPreview values={values} />
      }]
      } />);

}

function CountBadge({ value, limit }) {
  const n = String(value ?? "").length;
  if (!n) return null;
  return (
    <span
      title={`${n} of about ${limit} characters Google shows`}
      className={`shrink-0 rounded-full px-1.5 py-0.5 text-[0.65rem] font-semibold tabular-nums ${
      n > limit ? "bg-amber-100 text-amber-700" : "bg-beige text-muted"}`
      }>
      {n}
    </span>);

}

// Approximates how the entry will read in a search result, so the admin can see
// where Google will cut the line rather than counting characters by hand.
function SerpPreview({ values }) {
  const title = String(values.title ?? "").trim();
  const description = String(values.description ?? "").trim();
  const path = String(values.path ?? "");

  const clip = (s, n) => s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s;

  return (
    <div className="rounded-2xl border border-border bg-ivory p-5">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted">
        How this will look in Google
      </p>
      <div className="max-w-xl">
        <div className="text-xs text-warmbrown/70">
          himalayanfurnituremart.in{path && path !== "/" ? ` › ${path.replace(/^\//, "")}` : ""}
        </div>
        <div className="mt-0.5 text-lg leading-snug text-[#1a0dab]">
          {title ? clip(title, TITLE_LIMIT) : "Your meta title appears here"}
        </div>
        <div className="mt-1 text-sm leading-snug text-warmbrown/85">
          {description ?
          clip(description, DESC_LIMIT) :
          "Your meta description appears here — this is the text that persuades someone to click through."}
        </div>
      </div>
      {(title.length > TITLE_LIMIT || description.length > DESC_LIMIT) &&
      <p className="mt-3 text-xs text-amber-700">
          Trimmed above where Google is likely to cut it. Shorten if the important
          words fall past the cut.
        </p>
      }
    </div>);

}
