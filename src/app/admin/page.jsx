"use client";

import * as React from "react";
import Link from "next/link";
import {
  Sofa, Images, Inbox, Newspaper,
  ArrowUpRight, UserRound, ShoppingCart } from
"lucide-react";
import { useAdminData } from "@/store/admin-data";
import { useAdminAuth, useCan } from "@/store/admin-auth";
import { useMounted } from "@/lib/use-mounted";
import { getAnalytics } from "@/lib/api";
import { BusinessOverview } from "@/components/admin/business-overview";

// Tiles are keyed by the module that feeds them, so the dashboard shows a role
// only the figures it is allowed to see — and, just as importantly, only
// fetches those. Requesting a module the role lacks would 403 and paint an
// error banner over an otherwise working page.
const TILE_MODULES = {
  products: "products",
  gallery: "gallery",
  blogs: "blogs",
  leads: "leads",
  orders: "orders",
  customers: "customers"
};

export default function AdminDashboard() {
  const mounted = useMounted();
  const { data, load } = useAdminData();
  const { user } = useAdminAuth();
  const can = useCan();

  const [summary, setSummary] = React.useState(null);
  const [summaryError, setSummaryError] = React.useState("");

  const canSee = React.useCallback((key) => can(TILE_MODULES[key]), [can]);

  React.useEffect(() => {
    if (!mounted) return;
    ["products", "gallery", "blogs", "leads"].
    filter((e) => can(TILE_MODULES[e])).
    forEach((e) => load(e));
  }, [mounted, load, can]);

  // Real commerce figures (status-aware: revenue excludes cancelled orders,
  // delivered revenue is realised). Gated on `dashboard: view`, which every
  // built-in role holds — the separate Analytics page has been removed.
  React.useEffect(() => {
    if (!mounted || !can("dashboard")) return;
    getAnalytics().
    then(setSummary).
    catch((e) => setSummaryError(e?.message || "Failed to load business figures"));
  }, [mounted, can]);

  if (!mounted) return null;

  const counts = {
    products: (data.products ?? []).length,
    gallery: (data.gallery ?? []).length,
    blogs: (data.blogs ?? []).length,
    leads: (data.leads ?? []).length
  };

  // Orders and Customers moved here from the (now removed) Analytics page, so
  // no figure that page carried was lost.
  const stats = [
  { key: "products", label: "Products", value: counts.products, icon: Sofa, href: "/admin/products", trend: "+3 this month" },
  { key: "gallery", label: "Gallery Images", value: counts.gallery, icon: Images, href: "/admin/gallery", trend: "+5 this month" },
  { key: "leads", label: "New Leads", value: counts.leads, icon: Inbox, href: "/admin/leads", trend: "+12 this week" },
  { key: "blogs", label: "Blog Posts", value: counts.blogs, icon: Newspaper, href: "/admin/blogs", trend: "+1 this month" },
  {
    key: "orders",
    label: "Orders",
    value: summary ? summary.ordersValid ?? summary.orders ?? 0 : "—",
    icon: ShoppingCart,
    href: "/admin/orders",
    trend: summary ? `${summary.ordersCancelled ?? 0} cancelled` : ""
  },
  {
    key: "customers",
    label: "Customers",
    value: summary ? summary.customers ?? 0 : "—",
    icon: UserRound,
    href: "/admin/customers",
    trend: summary ? "Total" : ""
  }].
  filter((s) => canSee(s.key));

  const recentLeads = can("leads") ? (data.leads ?? []).slice(0, 5) : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold text-charcoal">
          Welcome back, {user?.name?.split(" ")[0] ?? "there"} 👋
        </h1>
        <p className="mt-1 text-warmbrown/70">
          Here's what's happening with Himalayan Furniture Mart today.
        </p>
      </div>

      {/* Content stats */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) =>
        <Link
          key={s.label}
          href={s.href}
          className="group rounded-2xl border border-border bg-surface p-5 transition-all hover:-translate-y-0.5 hover:shadow-soft">
          
            <div className="flex items-center justify-between">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand">
                <s.icon size={22} />
              </span>
              <ArrowUpRight size={18} className="text-muted opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
            <div className="mt-4 font-sans text-3xl font-bold text-charcoal">
              {s.value}
            </div>
            <div className="text-sm text-muted">{s.label}</div>
            {s.trend &&
            <div className="mt-2 text-xs font-medium text-success">{s.trend}</div>
            }
          </Link>
        )}
      </div>

      {/* Commerce figures — Super Admins and Admins alike */}
      <BusinessOverview summary={summary} error={summaryError} />

      {/* Recent leads — only for roles that hold the Leads module */}
      {can("leads") &&
      <div className="rounded-2xl border border-border bg-surface">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="font-display text-lg font-semibold text-charcoal">
            Recent Enquiries
          </h2>
          <Link href="/admin/leads" className="text-sm font-medium text-brand hover:underline">
            View all
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wider text-muted">
                <th className="px-5 py-3 font-semibold">Lead</th>
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 font-semibold">City</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {recentLeads.map((l) =>
              <tr key={l.id} className="hover:bg-beige/40">
                  <td className="px-5 py-3 font-medium text-charcoal">{l.name}</td>
                  <td className="px-5 py-3 text-warmbrown">{l.product}</td>
                  <td className="px-5 py-3 text-warmbrown">{l.city}</td>
                  <td className="px-5 py-3">
                    <StatusPill status={l.status} />
                  </td>
                  <td className="px-5 py-3 text-muted">{l.date}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
      }
    </div>);

}

function StatusPill({ status }) {
  const map = {
    New: "bg-brand/10 text-brand",
    Contacted: "bg-bronze/15 text-walnut",
    Quoted: "bg-amber-100 text-amber-700",
    Won: "bg-success/10 text-success"
  };
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${map[status] ?? "bg-beige text-warmbrown"}`}>
      {status}
    </span>);

}
