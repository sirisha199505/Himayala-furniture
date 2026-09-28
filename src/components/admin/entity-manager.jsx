"use client";

import * as React from "react";
import { Plus, Search, Pencil, Trash2, ImageOff, RotateCcw, Upload, X, Lock, Download, Eye, SlidersHorizontal, ChevronDown } from "lucide-react";
import { useAdminData } from "@/store/admin-data";
import { useCan } from "@/store/admin-auth";
import { useMounted } from "@/lib/use-mounted";
import { cn } from "@/lib/utils";
import { ENTITY_MODULE, exportEntity } from "@/lib/api";
import { DEFAULT_FINISH_HEX, suggestFinishHex } from "@/lib/finish-colors";
import { PageHeading } from "@/components/admin/page-heading";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle } from
"@/components/ui/dialog";

export function EntityManager({
  entity,
  title,
  description,
  columns,
  fields,
  singular,
  // Permission module this screen belongs to. Defaults to the entity's own
  // module; every Add/Edit/Delete/Export control below is drawn only if the
  // signed-in user holds the matching action. The API re-checks all of them.
  module: moduleKey,
  canCreate = true,
  // Row-level gate: return false to make a record read-only (Edit/Delete are
  // replaced by a lock hint) even when the user holds the permission.
  canModify = () => true,
  lockedHint = "Read-only",
  // Rendered under the header — used by User Management for its role legend.
  toolbar = null,
  // Widen the create/edit dialog for forms carrying a permission matrix.
  wide = false,
  // Dropdown filters shown beside the search box:
  //   { key, label, options: [{ value, label }], param? }
  // `key` is the record field to match on; `param` is the API query parameter
  // the same filter maps to (defaults to `key`) so Export CSV returns the same
  // rows the table is showing.
  filters = []

}) {
  const mounted = useMounted();
  const can = useCan();
  const { data, add, update, remove, load, reset, loading, error } = useAdminData();
  const records = data[entity] ?? [];
  const isLoading = loading?.[entity];
  const [query, setQuery] = React.useState("");
  const [editing, setEditing] = React.useState(null);
  const [creating, setCreating] = React.useState(false);
  const [confirmId, setConfirmId] = React.useState(null);
  const [formError, setFormError] = React.useState("");
  const [exporting, setExporting] = React.useState(false);
  const [exportError, setExportError] = React.useState("");
  // { [filter.key]: selected value }. An absent/empty value means "all".
  const [filterValues, setFilterValues] = React.useState({});

  const mod = moduleKey ?? ENTITY_MODULE[entity];
  const mayCreate = canCreate && can(mod, "create");
  const mayEdit = can(mod, "edit");
  const mayDelete = can(mod, "delete");
  const mayExport = can(mod, "export");
  const readOnly = !mayEdit && !mayDelete;

  React.useEffect(() => {
    if (mounted) load(entity);
  }, [mounted, entity, load]);

  const activeFilters = filters.filter((f) => filterValues[f.key]);

  async function onExport() {
    setExporting(true);
    setExportError("");
    try {
      // Send the active filters (and the search term) so the CSV matches the
      // table. The API applies the same rules server-side.
      await exportEntity(entity, {
        ...Object.fromEntries(
          activeFilters.map((f) => [f.param ?? f.key, filterValues[f.key]])
        ),
        search: query || undefined
      });
    } catch (e) {
      setExportError(e?.message || "Export failed.");
    } finally {
      setExporting(false);
    }
  }

  if (!mounted) return null;

  const filtered = records.filter((r) => {
    for (const f of activeFilters) {
      if (String(r[f.key] ?? "") !== String(filterValues[f.key])) return false;
    }
    if (query && !JSON.stringify(r).toLowerCase().includes(query.toLowerCase())) {
      return false;
    }
    return true;
  });

  // Spell out what the box searches (its visible, non-image columns) instead of
  // a vague "Search products…", so admins know what terms will match.
  const searchableLabels = columns.
  filter((c) => !c.image && c.key !== "image").
  map((c) => c.label.toLowerCase());
  const searchPlaceholder = searchableLabels.length ?
  `Search by ${searchableLabels.slice(0, 4).join(", ")}…` :
  `Search ${title.toLowerCase()}…`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <PageHeading
        title={title}
        description={description}
        actions={
        <>
            {/* Design-system buttons rather than the hand-rolled pills these
                were: same shape, but one place decides how they look. */}
            <Button
            variant="outline"
            size="sm"
            onClick={() => reset(entity)}
            disabled={isLoading}
            title="Reload from server">

              <RotateCcw size={15} className={isLoading ? "animate-spin" : ""} /> Refresh
            </Button>
            {mayExport &&
          <Button
            variant="outline"
            size="sm"
            onClick={onExport}
            disabled={exporting}
            title={`Download ${title.toLowerCase()} as CSV`}>

                <Download size={15} /> {exporting ? "Exporting…" : "Export CSV"}
              </Button>
          }
            {mayCreate &&
          <Button size="sm" onClick={() => setCreating(true)}>
                <Plus size={16} /> Add {singular}
              </Button>
          }
          </>
        } />


      {toolbar}

      {/* Search + filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <div className="relative w-full lg:max-w-md">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={`Search ${title}`}
            className="w-full rounded-full border border-border bg-surface py-2.5 pl-11 pr-4 text-sm outline-none focus:border-brand" />

        </div>

        {filters.length > 0 &&
        <div className="flex flex-wrap items-center gap-2">
            {filters.map((f) => {
            const value = filterValues[f.key] ?? "";
            return (
              <div key={f.key} className="relative">
                  <select
                  value={value}
                  onChange={(e) =>
                  setFilterValues((s) => ({ ...s, [f.key]: e.target.value }))
                  }
                  aria-label={`Filter by ${f.label}`}
                  className={cn(
                    "appearance-none rounded-full border bg-surface py-2.5 pl-9 pr-8 text-sm outline-none focus:border-brand",
                    value ? "border-brand text-brand font-medium" : "border-border text-charcoal"
                  )}>

                    <option value="">All {f.label.toLowerCase()}</option>
                    {f.options.map((o) =>
                  <option key={o.value} value={o.value}>{o.label}</option>
                  )}
                  </select>
                  <SlidersHorizontal
                  size={14}
                  className={cn(
                    "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2",
                    value ? "text-brand" : "text-muted"
                  )} />

                  <ChevronDown
                  size={14}
                  className={cn(
                    "pointer-events-none absolute right-3 top-1/2 -translate-y-1/2",
                    value ? "text-brand" : "text-muted"
                  )} />

                </div>);

          })}
            {activeFilters.length > 0 &&
          <button
            onClick={() => setFilterValues({})}
            className="flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-muted hover:text-brand">

                <X size={13} /> Clear filters
              </button>
          }
          </div>
        }
      </div>

      {/* Error banner */}
      {(error || exportError) &&
      <div className="rounded-xl border border-brand/30 bg-brand/5 px-4 py-3 text-sm text-brand">
          {error || exportError}
        </div>
      }

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs uppercase tracking-wider text-muted">
                {columns.map((c) =>
                <th key={c.key} className="px-4 py-3 font-semibold">{c.label}</th>
                )}
                <th className="px-4 py-3 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((r) =>
              <tr key={r.id} className="hover:bg-beige/40">
                  {columns.map((c) =>
                <td key={c.key} className="px-4 py-3 align-middle">
                      {c.render ?
                  c.render(r) :
                  c.image ?
                  <Thumb src={r[c.key]} /> :

                  <span className="line-clamp-1 text-charcoal">
                          {String(r[c.key] ?? "—")}
                        </span>
                  }
                    </td>
                )}
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {readOnly ?
                    // The role grants View but not Edit or Delete: say so once,
                    // rather than showing buttons the API would reject.
                    <span
                      title="Your role can view these records but not change them"
                      className="flex items-center gap-1.5 text-xs text-muted">
                          <Eye size={13} /> View only
                        </span> :
                    canModify(r) ?
                    <>
                          {mayEdit &&
                      <IconBtn label="Edit" onClick={() => setEditing(r)}>
                            <Pencil size={15} />
                          </IconBtn>
                      }
                          {mayDelete &&
                      <IconBtn label="Delete" danger onClick={() => setConfirmId(r.id)}>
                            <Trash2 size={15} />
                          </IconBtn>
                      }
                        </> :

                    <span
                      title={lockedHint}
                      className="flex items-center gap-1.5 text-xs text-muted">
                          <Lock size={13} /> {lockedHint}
                        </span>
                    }
                    </div>
                  </td>
                </tr>
              )}
              {filtered.length === 0 &&
              <tr>
                  <td colSpan={columns.length + 1} className="px-4 py-12 text-center text-muted">
                    {isLoading ?
                  "Loading…" :
                  records.length > 0 ?
                  `No ${title.toLowerCase()} match these filters.` :
                  `No ${title.toLowerCase()} found.`}
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-muted">
        {filtered.length} {filtered.length === 1 ? singular.toLowerCase() : title.toLowerCase()}
        {/* Say what's hidden, so an unexpectedly short table is explainable. */}
        {(activeFilters.length > 0 || query) && filtered.length !== records.length &&
        <> of {records.length} — filtered</>
        }
      </p>

      {/* Create / Edit dialog */}
      <EntityForm
        wide={wide}
        open={creating || !!editing}
        onClose={() => {
          setCreating(false);
          setEditing(null);
          setFormError("");
        }}
        fields={fields}
        singular={singular}
        initial={editing}
        error={formError}
        onSubmit={async (values) => {
          setFormError("");
          const res = editing ?
          await update(entity, editing.id, values) :
          await add(entity, values);
          if (res?.ok) {
            setCreating(false);
            setEditing(null);
          } else {
            setFormError(res?.error || "Something went wrong. Please try again.");
          }
        }} />
      

      {/* Delete confirm */}
      <Dialog open={!!confirmId} onOpenChange={(o) => !o && setConfirmId(null)}>
        <DialogContent className="max-w-sm">
          <DialogTitle className="text-xl font-semibold">
            Delete this {singular.toLowerCase()}?
          </DialogTitle>
          <p className="mt-2 text-warmbrown/80">
            This {singular.toLowerCase()} will be removed from your store and will no
            longer be visible to customers. You can't undo this, so please make sure
            before you continue.
          </p>
          <div className="mt-5 flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setConfirmId(null)}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              className="flex-1 !bg-brand hover:!bg-brand-dark"
              onClick={async () => {
                if (confirmId) await remove(entity, confirmId);
                setConfirmId(null);
              }}>
              
              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>);

}

function EntityForm({
  open,
  onClose,
  fields,
  initial,
  singular,
  error,
  onSubmit,
  wide = false

}) {
  const [values, setValues] = React.useState({});
  const [errors, setErrors] = React.useState({});

  React.useEffect(() => {
    if (!open) return;
    const init = {};
    for (const f of fields) {
      let raw = initial?.[f.name];
      if (f.type === "image" && !raw && Array.isArray(initial?.images)) {
        raw = (initial?.images)[0];
      }
      if (f.type === "gallery") {
        // A multi-image field holds an array of URLs / data-URLs.
        const arr = Array.isArray(raw) ? raw : raw ? [raw] : [];
        init[f.name] = arr.filter(Boolean);
      } else
      if (f.type === "colors") {
        // A list of finishes: [{ name, hex, image? }, …].
        init[f.name] = Array.isArray(raw) ?
        raw.map((c) => ({ name: c?.name ?? "", hex: c?.hex ?? "#8a6d3b", image: c?.image ?? "" })) :
        [];
      } else
      if (f.type === "stats" || f.type === "specs") {
        // Label/value rows: [{ label, value }, …].
        init[f.name] = Array.isArray(raw) ?
        raw.map((s) => ({ label: s?.label ?? "", value: s?.value ?? "" })) :
        [];
      } else
      if (f.type === "custom")
      // A caller-rendered control (e.g. the permission matrix). Its value is
      // whatever shape the caller wants — never coerced to a string.
      init[f.name] = raw !== undefined ? raw : f.defaultValue ?? null;else
      if (f.type === "boolean")
      // On a new record there's nothing to read, so `defaultValue` decides —
      // some toggles (e.g. a testimonial's "Approved") should start on.
      init[f.name] = raw === undefined || raw === null ?
      f.defaultValue === true :
      raw === true || raw === "true" || raw === "t" || raw === "Yes" || raw === 1;else
      if (f.type === "tags") init[f.name] = Array.isArray(raw) ? raw.join(", ") : raw ?? "";else
      init[f.name] = raw ?? "";
    }
    setValues(init);
    setErrors({});
    // Re-populate only when the dialog opens or the record being edited changes
    // — NOT on every parent re-render. `fields` is a fresh array literal each
    // render, so depending on it here would reset the form (wiping in-progress
    // edits) whenever the parent re-renders (e.g. a background list refresh).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initial?.id]);

  function set(name, v) {
    setValues((s) => ({ ...s, [name]: v }));
    // Clear a field's error as soon as the user edits it.
    setErrors((e) => e[name] ? { ...e, [name]: undefined } : e);
  }

  // Validate every field and return a { name: message } map of problems.
  function validate() {
    const errs = {};
    for (const f of fields) {
      if (f.readOnly) continue; // not user-editable → nothing to validate
      const raw = values[f.name];

      if (f.type === "custom") {
        // Only the caller knows what a valid value looks like here.
        const msg = f.validate?.(raw, values);
        if (msg) errs[f.name] = msg;
        continue;
      }

      if (f.type === "gallery") {
        const arr = Array.isArray(raw) ? raw.filter(Boolean) : [];
        if (f.required && arr.length === 0) {
          errs[f.name] = `Please add at least one image.`;
        }
        continue;
      }

      const str = String(raw ?? "").trim();

      if (f.required && str === "") {
        errs[f.name] = `${f.label} is required.`;
        continue;
      }
      if (f.type === "number" && str !== "") {
        const n = Number(str);
        if (!Number.isFinite(n)) {
          errs[f.name] = "Enter a valid number.";
          continue;
        }
        const min = f.min ?? 0;
        if (n < min) errs[f.name] = `Must be ${min} or more.`;else
        if (f.max != null && n > f.max) errs[f.name] = `Must be ${f.max} or less.`;
      }
    }
    return errs;
  }

  function submit(e) {
    e.preventDefault();

    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    const out = {};
    for (const f of fields) {
      const v = values[f.name];
      if (f.type === "custom")
      out[f.name] = v;else
      if (f.type === "number") {
        // Clamp within [min, max] so negatives / out-of-range never get saved,
        // even if the browser's native validation is bypassed. min defaults to 0.
        let n = Number(v) || 0;
        const min = f.min ?? 0;
        if (n < min) n = min;
        if (f.max != null && n > f.max) n = f.max;
        out[f.name] = n;
      } else
      if (f.type === "boolean")
      out[f.name] = v === true;else
      if (f.type === "gallery")
      out[f.name] = (Array.isArray(v) ? v : []).filter(Boolean);else
      if (f.type === "stats" || f.type === "specs")
      // Drop half-filled rows: a value with no label (or the reverse) would
      // render as a blank cell on the site.
      out[f.name] = (Array.isArray(v) ? v : []).
      map((s) => ({
        label: String(s?.label ?? "").trim(),
        value: String(s?.value ?? "").trim()
      })).
      filter((s) => s.label && s.value);else
      if (f.type === "colors")
      out[f.name] = (Array.isArray(v) ? v : []).
      map((c) => {
        const o = { name: String(c?.name ?? "").trim(), hex: String(c?.hex ?? "").trim() };
        const img = String(c?.image ?? "").trim();
        if (img) o.image = img;
        return o;
      }).
      filter((c) => c.name);else
      if (f.type === "tags")
      out[f.name] = String(v ?? "").
      split(",").
      map((x) => x.trim()).
      filter(Boolean);else
      out[f.name] = v ?? "";
    }
    // keep an images[] array in sync when an image field exists (for site rendering)
    if (fields.some((f) => f.type === "image") && out.image && !out.images) {
      out.images = [out.image];
    }
    // A gallery named "images" also feeds the single `image` used in some lists.
    if (Array.isArray(out.images) && out.images.length && !out.image) {
      out.image = out.images[0];
    }
    onSubmit(out);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className={cn("max-h-[90vh] overflow-y-auto", wide ? "max-w-4xl" : "max-w-2xl")}>
        <DialogTitle className="text-2xl font-semibold">
          {initial ? `Edit ${singular}` : `Add ${singular}`}
        </DialogTitle>
        {error &&
        <div className="mt-4 rounded-xl border border-brand/30 bg-brand/5 px-4 py-3 text-sm text-brand">
            {error}
          </div>
        }
        <form onSubmit={submit} className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {fields.map((f) =>
          <div key={f.name} className={f.full || f.type === "textarea" ? "sm:col-span-2" : ""}>
              <label className="mb-1.5 block text-sm font-medium text-charcoal">
                {f.label} {f.required && !f.readOnly && <span className="text-brand">*</span>}
              </label>
              {f.readOnly ?
            <div className="w-full rounded-xl border border-border bg-beige/40 px-4 py-2.5 text-sm text-warmbrown">
                  {(() => {
                const v = values[f.name];
                if (Array.isArray(v)) return v.length ? v.join(", ") : "—";
                return v !== undefined && v !== null && v !== "" ? String(v) : "—";
              })()}
                </div> :
            f.type === "boolean" ?
            <select
              value={values[f.name] ? "Yes" : "No"}
              onChange={(e) => set(f.name, e.target.value === "Yes")}
              className="w-full rounded-xl border border-border bg-ivory px-4 py-2.5 text-sm outline-none focus:border-brand">

                  <option value="No">No</option>
                  <option value="Yes">Yes</option>
                </select> :
            f.type === "textarea" ?
            <textarea
              rows={4}
              required={f.required}
              value={String(values[f.name] ?? "")}
              onChange={(e) => set(f.name, e.target.value)}
              placeholder={f.placeholder}
              className="w-full rounded-xl border border-border bg-ivory px-4 py-2.5 text-sm outline-none focus:border-brand" /> :

            f.type === "custom" ?
            // The caller owns the control entirely — it gets the current value
            // plus the rest of the form, so it can react to sibling fields
            // (the permission matrix keys off the selected role).
            f.render({
              value: values[f.name],
              onChange: (v) => set(f.name, v),
              values,
              set,
              // The full row being edited, for display-only panels that need
              // columns the form doesn't edit (e.g. an order's address).
              record: initial
            }) :
            f.type === "select" ?
            <select
              value={String(values[f.name] ?? "")}
              onChange={(e) => set(f.name, e.target.value)}
              className={cn(
                "w-full rounded-xl border bg-ivory px-4 py-2.5 text-sm outline-none focus:border-brand",
                errors[f.name] ? "border-brand" : "border-border"
              )}>

                  <option value="">{f.placeholder ?? "Select…"}</option>
                  {/* Options are plain strings, or { value, label } when the
                      stored value differs from what's shown (role ids). */}
                  {f.options?.map((o) => {
                const opt = typeof o === "object" && o !== null ? o : { value: o, label: o };
                return (
                  <option key={String(opt.value)} value={String(opt.value)} disabled={opt.disabled}>
                        {opt.label}
                      </option>);

              })}
                </select> :
            f.type === "gallery" ?
            <GalleryField
              value={Array.isArray(values[f.name]) ? values[f.name] : []}
              onChange={(arr) => set(f.name, arr)} /> :
            f.type === "stats" ?
            <PairsField
              value={Array.isArray(values[f.name]) ? values[f.name] : []}
              onChange={(arr) => set(f.name, arr)}
              max={f.max ?? 4}
              first="value" second="label"
              firstLabel="Figure" secondLabel="Caption"
              preview
              addLabel="Add figure"
              help="Short, concrete numbers work best: an area, a timeline, a percentage gained, a rating. Half-filled rows are dropped when you save." /> :
            f.type === "specs" ?
            <PairsField
              value={Array.isArray(values[f.name]) ? values[f.name] : []}
              onChange={(arr) => set(f.name, arr)}
              max={f.max ?? 12}
              first="label" second="value"
              firstLabel="Specification" secondLabel="Detail"
              addLabel="Add specification"
              help="Appears in the Specifications table on the product page, in this order. Half-filled rows are dropped when you save." /> :
            f.type === "colors" ?
            <ColorsField
              value={Array.isArray(values[f.name]) ? values[f.name] : []}
              onChange={(arr) => set(f.name, arr)} /> :
            f.type === "image" ?
            <SingleImageField
              required={f.required}
              value={String(values[f.name] ?? "")}
              onChange={(v) => set(f.name, v)} /> :

            <input
              type={f.type === "number" ? "number" : "text"}
              required={f.required}
              min={f.type === "number" ? f.min ?? 0 : undefined}
              max={f.type === "number" ? f.max : undefined}
              step={f.type === "number" ? f.step ?? "any" : undefined}
              value={String(values[f.name] ?? "")}
              onChange={(e) => set(f.name, e.target.value)}
              placeholder={f.placeholder}
              className={cn(
                "w-full rounded-xl border bg-ivory px-4 py-2.5 text-sm outline-none focus:border-brand",
                errors[f.name] ? "border-brand" : "border-border"
              )} />

            }
              {errors[f.name] ?
            <p className="mt-1 text-xs text-brand">{errors[f.name]}</p> :
            f.hint ?
            <p className="mt-1 text-xs text-muted">{f.hint}</p> :
            null}
            </div>
          )}
          <div className="sm:col-span-2 mt-2 flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1">
              {initial ? "Save Changes" : `Add ${singular}`}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>);

}

// Single-image field: a URL input plus an "upload from device" option.
function SingleImageField({ value = "", onChange }) {
  const fileRef = React.useRef(null);

  function onFile(e) {
    const file = (e.target.files || [])[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result);
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  // `type="text"` (not "url") so device uploads, which produce long data: URLs,
  // aren't rejected by native URL validation. Required-ness is enforced by the
  // form's own validate().
  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <input
          type="text"
          value={value?.startsWith("data:") ? "" : value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={value?.startsWith("data:") ? "Uploaded image ✓" : "https://…/image.jpg"}
          className="flex-1 rounded-xl border border-border bg-ivory px-4 py-2.5 text-sm outline-none focus:border-brand" />

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          onChange={onFile}
          className="hidden" />

        <Button
          type="button"
          variant="outline"
          onClick={() => fileRef.current?.click()}>

          <Upload size={16} /> Upload
        </Button>
      </div>
      <Thumb src={value} large />
    </div>);

}

// Multi-image field: add images by URL or by uploading from the device
// (read as data-URLs). The first image acts as the cover.
function GalleryField({ value = [], onChange }) {
  const [url, setUrl] = React.useState("");
  const fileRef = React.useRef(null);

  function addUrl() {
    const u = url.trim();
    if (!u) return;
    onChange([...value, u]);
    setUrl("");
  }

  function removeAt(i) {
    onChange(value.filter((_, idx) => idx !== i));
  }

  function onFiles(e) {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    Promise.all(
      files.map(
        (file) =>
        new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(file);
        })
      )
    ).then((datas) => {
      const valid = datas.filter(Boolean);
      if (valid.length) onChange([...value, ...valid]);
    });
    e.target.value = ""; // allow re-picking the same file
  }

  return (
    <div className="space-y-3">
      {value.length > 0 &&
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
          {value.map((src, i) =>
        <div key={i} className="relative">
              <Thumb src={src} large />
              <button
            type="button"
            onClick={() => removeAt(i)}
            aria-label="Remove image"
            className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full bg-charcoal/70 text-white hover:bg-brand">

                <X size={13} />
              </button>
              {i === 0 &&
          <span className="absolute bottom-1 left-1 rounded bg-charcoal/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  Cover
                </span>
          }
            </div>
        )}
        </div>
      }

      <div className="flex gap-2">
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addUrl();
            }
          }}
          placeholder="https://…/image.jpg"
          className="flex-1 rounded-xl border border-border bg-ivory px-4 py-2.5 text-sm outline-none focus:border-brand" />

        <Button type="button" variant="outline" onClick={addUrl}>
          <Plus size={16} /> Add
        </Button>
      </div>

      <div>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          onChange={onFiles}
          className="hidden" />

        <Button
          type="button"
          variant="secondary"
          onClick={() => fileRef.current?.click()}>

          <Upload size={16} /> Upload from device
        </Button>
        <p className="mt-1 text-xs text-muted">
          Add multiple image links or upload photos from your device. The first
          image is used as the cover.
        </p>
      </div>
    </div>);

}

// Editor for a list of { label, value } rows. Two screens need one:
//   • case-study Key Figures — the "140 sq ft / 4 weeks / +40%" strip, where
//     the value is the headline and the label its caption (so value comes
//     first, and a preview of the strip is worth showing);
//   • product Specifications — a plain label→value table, read left to right.
//
// `first`/`second` decide which key leads, so the editor reads in the same
// order as the thing it produces.
function PairsField({
  value = [],
  onChange,
  max = 4,
  first = "value",
  second = "label",
  firstLabel = "Figure",
  secondLabel = "Caption",
  preview = false,
  addLabel = "Add row",
  help
}) {
  const PLACEHOLDER = {
    Figure: "140 sq ft", Caption: "Area",
    Specification: "Primary Material", Detail: "Engineered Wood, Laminate"
  };

  function update(i, patch) {
    onChange(value.map((s, idx) => idx === i ? { ...s, ...patch } : s));
  }
  function add() {
    onChange([...value, { label: "", value: "" }]);
  }
  function removeAt(i) {
    onChange(value.filter((_, idx) => idx !== i));
  }

  return (
    <div className="space-y-3">
      {value.length > 0 &&
      <div className="rounded-2xl border border-border bg-ivory/60 p-3">
          <div className="grid grid-cols-[1fr_1fr_auto] gap-2 pb-1 text-xs font-semibold uppercase tracking-wider text-muted">
            <span>{firstLabel}</span>
            <span>{secondLabel}</span>
            <span className="w-9" />
          </div>
          <div className="space-y-2">
            {value.map((s, i) =>
          <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-center gap-2">
                <input
              type="text"
              value={s[first] ?? ""}
              onChange={(e) => update(i, { [first]: e.target.value })}
              placeholder={PLACEHOLDER[firstLabel]}
              aria-label={`${firstLabel} ${i + 1}`}
              className="w-full rounded-xl border border-border bg-ivory px-4 py-2.5 text-sm outline-none focus:border-brand" />

                <input
              type="text"
              value={s[second] ?? ""}
              onChange={(e) => update(i, { [second]: e.target.value })}
              placeholder={PLACEHOLDER[secondLabel]}
              aria-label={`${secondLabel} ${i + 1}`}
              className="w-full rounded-xl border border-border bg-ivory px-4 py-2.5 text-sm outline-none focus:border-brand" />

                <button
              type="button"
              onClick={() => removeAt(i)}
              aria-label={`Remove row ${i + 1}`}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-charcoal/70 text-white hover:bg-brand">

                  <X size={14} />
                </button>
              </div>
          )}
          </div>

          {/* Mirrors how the strip actually renders on the page. */}
          {preview && value.some((s) => s.value || s.label) &&
        <div className="mt-4 rounded-xl border border-border bg-surface">
              <div className="grid grid-cols-2 divide-x divide-border lg:grid-cols-4">
                {value.filter((s) => s.value || s.label).map((s, i) =>
            <div key={i} className="px-3 py-4 text-center">
                    <div className="font-display text-2xl font-bold text-brand">
                      {s.value || "—"}
                    </div>
                    <div className="mt-0.5 text-xs text-muted">{s.label || "—"}</div>
                  </div>
            )}
              </div>
            </div>
        }
        </div>
      }

      {value.length < max ?
      <Button type="button" variant="outline" size="sm" onClick={add}>
          <Plus size={16} /> {addLabel}
        </Button> :

      <p className="text-xs text-muted">
          Maximum of {max} rows — remove one to add another.
        </p>
      }
      {help && <p className="text-xs text-muted">{help}</p>}
    </div>);

}

// Editor for a product's finishes: a list of { name, hex } swatches. Each row
// pairs a colour picker (hex) with a label; both feed the storefront's
// "Available Finishes" selector. Order matters — finish #1 highlights image #1.
function ColorsField({ value = [], onChange }) {
  function update(i, patch) {
    onChange(value.map((c, idx) => idx === i ? { ...c, ...patch } : c));
  }
  function add() {
    onChange([...value, { name: "", hex: DEFAULT_FINISH_HEX, image: "" }]);
  }
  function removeAt(i) {
    onChange(value.filter((_, idx) => idx !== i));
  }

  // Typing a recognisable colour name fills the swatch in, but only while the
  // picker is still on its default — once someone chooses a colour deliberately
  // it is never overwritten.
  function setName(i, name) {
    const current = value[i];
    const untouched =
    !current?.hex || current.hex.toLowerCase() === DEFAULT_FINISH_HEX;
    const suggested = untouched ? suggestFinishHex(name) : null;
    update(i, suggested ? { name, hex: suggested } : { name });
  }
  function onFile(i, e) {
    const file = (e.target.files || [])[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => update(i, { image: String(reader.result) });
    reader.readAsDataURL(file);
    e.target.value = "";
  }

  return (
    <div className="space-y-3">
      {value.map((c, i) =>
      <div key={i} className="rounded-xl border border-border bg-ivory/60 p-3">
          <div className="flex items-center gap-2">
            <input
            type="color"
            value={c.hex || "#8a6d3b"}
            onChange={(e) => update(i, { hex: e.target.value })}
            aria-label="Finish colour"
            className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-border bg-ivory p-1" />

            <input
            type="text"
            value={c.name ?? ""}
            onChange={(e) => setName(i, e.target.value)}
            placeholder="Finish name (e.g. Walnut)"
            className="flex-1 rounded-xl border border-border bg-ivory px-4 py-2.5 text-sm outline-none focus:border-brand" />

            <input
            type="text"
            value={c.hex ?? ""}
            onChange={(e) => update(i, { hex: e.target.value })}
            placeholder="#7a5c45"
            className="w-24 rounded-xl border border-border bg-ivory px-3 py-2.5 text-sm outline-none focus:border-brand" />

            <button
            type="button"
            onClick={() => removeAt(i)}
            aria-label="Remove finish"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-charcoal/70 text-white hover:bg-brand">

              <X size={14} />
            </button>
          </div>

          {/* Offered when the swatch doesn't match the name it's under — which
              is the state every finish saved before this existed is in. */}
          {(() => {
          const suggested = suggestFinishHex(c.name);
          if (!suggested || suggested.toLowerCase() === String(c.hex ?? "").toLowerCase()) return null;
          return (
            <button
              type="button"
              onClick={() => update(i, { hex: suggested })}
              className="mt-2 flex items-center gap-1.5 text-xs font-medium text-brand hover:underline">

                <span
                className="h-3 w-3 rounded-full border border-black/10"
                style={{ backgroundColor: suggested }} />

                Match the swatch to “{c.name}”
              </button>);

        })()}

          <div className="mt-2 flex items-center gap-2">
            {c.image ? <Thumb src={c.image} /> : null}
            <input
            type="text"
            value={c.image ?? ""}
            onChange={(e) => update(i, { image: e.target.value })}
            placeholder="Image for this finish (URL, optional)"
            className="flex-1 rounded-xl border border-border bg-ivory px-4 py-2 text-sm outline-none focus:border-brand" />

            <label className="shrink-0 cursor-pointer rounded-xl border border-border bg-surface px-3 py-2 text-sm text-warmbrown hover:border-brand">
              <Upload size={14} className="mr-1 inline" /> Upload
              <input type="file" accept="image/*" onChange={(e) => onFile(i, e)} className="hidden" />
            </label>
            {c.image ?
            <button
              type="button"
              onClick={() => update(i, { image: "" })}
              className="shrink-0 text-xs text-muted hover:text-brand">
              Clear
            </button> : null}
          </div>
        </div>
      )}
      <Button type="button" variant="outline" onClick={add}>
        <Plus size={16} /> Add finish
      </Button>
      <p className="mt-1 text-xs text-muted">
        Each finish shows as a colour swatch on the product page. Add an image
        per finish so selecting that colour shows its matching photo. If a finish
        has no image, it falls back to the gallery photo at the same position.
      </p>
    </div>);

}

function Thumb({ src, large }) {
  const size = large ? "h-32 w-full" : "h-12 w-12";
  if (!src)
  return (
    <div className={`flex ${size} items-center justify-center rounded-lg bg-beige text-muted`}>
        <ImageOff size={18} />
      </div>);

  return (
    <div className={`relative ${size} overflow-hidden rounded-lg bg-beige`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt="" className="h-full w-full object-cover" />
    </div>);

}

function IconBtn({
  children,
  label,
  danger,
  onClick

}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
      danger ?
      "text-muted hover:bg-brand/10 hover:text-brand" :
      "text-muted hover:bg-beige hover:text-charcoal"}`
      }>
      
      {children}
    </button>);

}
