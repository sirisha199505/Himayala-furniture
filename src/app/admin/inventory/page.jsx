"use client";

import * as React from "react";
import { Minus, Plus, Check, Loader2, Search, ArrowUpDown, ArrowUp, ArrowDown, Download, Eye } from "lucide-react";
import { useAdminData } from "@/store/admin-data";
import { useCan } from "@/store/admin-auth";
import { useMounted } from "@/lib/use-mounted";
import { cn } from "@/lib/utils";
import { exportEntity } from "@/lib/api";
import { Button } from "@/components/ui/button";

const LOW_STOCK_THRESHOLD = 8;

// Stock status shown to the operations team. Note the storefront labels the
// zero-stock case "Made to Order" (it still takes enquiries); in here it is
// called "Out of Stock" because that is what needs restocking.
function statusOf(stock, inStock) {
  if (!inStock || stock <= 0) return "Out of Stock";
  return stock < LOW_STOCK_THRESHOLD ? "Low Stock" : "In Stock";
}

// Most-urgent first, which is also the sort order used by the Status column.
const STATUS_ORDER = ["Out of Stock", "Low Stock", "In Stock"];

const color = {
  "In Stock": "bg-success/10 text-success",
  "Low Stock": "bg-amber-100 text-amber-700",
  "Out of Stock": "bg-beige text-warmbrown"
};

// Numeric sort keys. Ascending "status" therefore means most-urgent first.
function sortValue(product, key) {
  const units = Math.max(0, Number(product.stock ?? 0));
  if (key === "units") return units;
  return STATUS_ORDER.indexOf(statusOf(units, product.inStock));
}

function SortHeader({ label, sortKey, sort, onSort }) {
  const active = sort?.key === sortKey;
  const Icon = !active ? ArrowUpDown : sort.dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th className="px-5 py-3 font-semibold">
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        aria-label={`Sort by ${label}`}
        className={cn(
          "inline-flex items-center gap-1.5 uppercase tracking-wider transition-colors hover:text-brand",
          active ? "text-brand" : "text-muted"
        )}>

        {label}
        <Icon size={13} />
      </button>
    </th>);

}

export default function AdminInventory() {
  const mounted = useMounted();
  const can = useCan();
  const { data, load, update, loading, error } = useAdminData();
  const [statusFilter, setStatusFilter] = React.useState("All");
  const [search, setSearch] = React.useState("");
  // null = keep the order the API returned; otherwise sort by column + direction.
  const [sort, setSort] = React.useState(null);
  const [exporting, setExporting] = React.useState(false);
  const [exportError, setExportError] = React.useState("");

  const mayEdit = can("inventory", "edit");
  const mayExport = can("inventory", "export");

  // Reads the `inventory` endpoints, not `products`: adjusting stock and
  // editing the catalogue are separate permissions, and the inventory endpoint
  // only accepts the stock fields.
  React.useEffect(() => {
    if (mounted) load("inventory");
  }, [mounted, load]);

  async function onExport() {
    setExporting(true);
    setExportError("");
    try {
      await exportEntity("inventory");
    } catch (e) {
      setExportError(e?.message || "Export failed.");
    } finally {
      setExporting(false);
    }
  }

  if (!mounted) return null;

  const products = data.inventory ?? [];

  // Live count per stock status, for the filter chips.
  const counts = products.reduce((m, p) => {
    const s = statusOf(Number(p.stock ?? 0), p.inStock);
    m[s] = (m[s] || 0) + 1;
    return m;
  }, {});

  const q = search.trim().toLowerCase();
  const filtered = products.filter((p) => {
    if (
    statusFilter !== "All" &&
    statusOf(Number(p.stock ?? 0), p.inStock) !== statusFilter)
    return false;
    if (q && !`${p.name ?? ""} ${p.category ?? ""}`.toLowerCase().includes(q))
    return false;
    return true;
  });

  // Sorting is applied after filtering so the chips and the column sort compose.
  const rows = sort ?
  [...filtered].sort((a, b) => {
    const diff = sortValue(a, sort.key) - sortValue(b, sort.key);
    return sort.dir === "asc" ? diff : -diff;
  }) :
  filtered;

  function toggleSort(key) {
    setSort((s) =>
    s?.key !== key ?
    { key, dir: "asc" } :
    s.dir === "asc" ? { key, dir: "desc" } : null
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-charcoal">Inventory</h1>
          <p className="mt-1 text-warmbrown/70">
            {mayEdit ? "Update the number of units in stock for each product." : "Stock levels across the catalogue."}{" "}
            Filter by stock status below, or sort by the Units and Status columns.
            Under {LOW_STOCK_THRESHOLD} units counts as Low Stock; zero units shows
            on the storefront as “Made to Order”.
          </p>
        </div>
        {mayExport &&
        <button
          onClick={onExport}
          disabled={exporting}
          className="flex shrink-0 items-center gap-1.5 rounded-full border border-border px-3 py-2 text-sm font-medium text-muted hover:border-brand hover:text-brand disabled:opacity-50">

            <Download size={15} /> {exporting ? "Exporting…" : "Export CSV"}
          </button>
        }
      </div>

      {(error || exportError) &&
      <div className="rounded-xl border border-brand/30 bg-brand/5 px-4 py-3 text-sm text-brand">
          {error || exportError}
        </div>
      }

      {/* Filter by stock status + search */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {["All", ...STATUS_ORDER].map((s) => {
            const n = s === "All" ? products.length : counts[s] ?? 0;
            const activeChip = statusFilter === s;
            return (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cn(
                  "rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors",
                  activeChip ?
                  "bg-brand text-white" :
                  "border border-border bg-surface text-charcoal hover:border-brand hover:text-brand"
                )}>

                {s} <span className={cn("tabular-nums", activeChip ? "text-white/70" : "text-muted")}>{n}</span>
              </button>);

          })}
        </div>
        <div className="relative sm:w-64">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, category…"
            aria-label="Search inventory"
            className="w-full rounded-full border border-border bg-surface py-2 pl-10 pr-4 text-sm outline-none focus:border-brand" />

        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted">
                <th className="px-5 py-3 font-semibold">Product</th>
                <th className="px-5 py-3 font-semibold">Category</th>
                <SortHeader label="Units" sortKey="units" sort={sort} onSort={toggleSort} />
                <SortHeader label="Status" sortKey="status" sort={sort} onSort={toggleSort} />
                <th className="px-5 py-3 text-right font-semibold">{mayEdit ? "Save" : ""}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map((p) =>
              <InventoryRow key={p.id} product={p} update={update} mayEdit={mayEdit} />
              )}
              {rows.length === 0 &&
              <tr>
                  <td colSpan={5} className="px-5 py-12 text-center text-muted">
                    {loading?.inventory ?
                    "Loading…" :
                    products.length === 0 ?
                    "No products yet." :
                    "No products match this filter."}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>);

}

function InventoryRow({ product, update, mayEdit }) {
  const initial = Math.max(0, Number(product.stock ?? 0));
  const [units, setUnits] = React.useState(initial);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  // Keep local state in sync if the underlying record reloads.
  React.useEffect(() => {
    setUnits(Math.max(0, Number(product.stock ?? 0)));
  }, [product.stock]);

  const dirty = units !== initial;
  const status = statusOf(units, product.inStock);

  function setSafe(n) {
    setUnits(Math.max(0, Number.isFinite(n) ? Math.floor(n) : 0));
    setSaved(false);
  }

  async function save() {
    setSaving(true);
    // Units in stock also drives the in-stock flag so the storefront stays consistent.
    const res = await update("inventory", product.id, { stock: units, inStock: units > 0 });
    setSaving(false);
    if (res?.ok) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }
  }

  return (
    <tr className="hover:bg-beige/40">
      <td className="px-5 py-3 font-medium text-charcoal">{String(product.name)}</td>
      <td className="px-5 py-3 text-warmbrown">{String(product.category ?? "—")}</td>
      <td className="px-5 py-3">
        {mayEdit ?
        <div className="inline-flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Decrease units"
            onClick={() => setSafe(units - 1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-charcoal transition-colors hover:border-brand hover:text-brand">

            <Minus size={15} />
          </button>
          <input
            type="number"
            min={0}
            value={units}
            onChange={(e) => setSafe(Number(e.target.value))}
            className="w-16 rounded-lg border border-border bg-ivory px-2 py-1.5 text-center text-sm outline-none focus:border-brand" />

          <button
            type="button"
            aria-label="Increase units"
            onClick={() => setSafe(units + 1)}
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-charcoal transition-colors hover:border-brand hover:text-brand">

            <Plus size={15} />
          </button>
        </div> :

        <span className="tabular-nums text-charcoal">{units}</span>
        }
      </td>
      <td className="px-5 py-3">
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${color[status]}`}>
          {status}
        </span>
      </td>
      <td className="px-5 py-3 text-right">
        {!mayEdit ?
        <span className="inline-flex items-center gap-1.5 text-xs text-muted" title="Your role can view stock but not change it">
            <Eye size={13} /> View only
          </span> :
        saved ?
        <span className="inline-flex items-center gap-1.5 text-sm font-medium text-success">
            <Check size={16} /> Saved
          </span> :

        <Button
          size="sm"
          variant="outline"
          disabled={!dirty || saving}
          onClick={save}>

            {saving ? <Loader2 size={15} className="animate-spin" /> : "Save"}
          </Button>
        }
      </td>
    </tr>);

}
