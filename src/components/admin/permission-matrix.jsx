"use client";

import * as React from "react";
import { Check, Minus, ShieldCheck, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { getPermissionCatalog } from "@/lib/api";

// ---------------------------------------------------------------------------
// The checkbox grid used to grant module-wise permissions: one row per module,
// one column per action, grouped by area. Rows a module doesn't support (there
// is no "Create a dashboard") render as a dash rather than a disabled box, so
// the grid reads as a statement of what's possible, not a wall of dead
// controls.
//
// The module and action lists come from the API's permission catalogue rather
// than being hard-coded here, so adding a module to lib/permissions.rb makes it
// appear in this grid with no frontend change.
// ---------------------------------------------------------------------------

// One shared fetch of the catalogue per page — it's a static list, and both the
// Roles page and the per-user override in User Management want it.
let catalogPromise = null;

export function usePermissionCatalog() {
  const [catalog, setCatalog] = React.useState(null);
  const [error, setError] = React.useState("");

  React.useEffect(() => {
    let alive = true;
    catalogPromise = catalogPromise || getPermissionCatalog();
    catalogPromise
      .then((c) => alive && setCatalog(c))
      .catch((e) => {
        // Don't cache a failure — a retry on the next mount should hit the API
        // again rather than replay the rejected promise forever.
        catalogPromise = null;
        if (alive) setError(e?.message || "Failed to load the permission list");
      });
    return () => {
      alive = false;
    };
  }, []);

  return { catalog, error };
}

// Grants that only make sense alongside View. The API normalises this too
// (Permissions.sanitize), so the grid and the stored map always agree.
function withView(actions) {
  return actions.length && !actions.includes("view") ? ["view", ...actions] : actions;
}

export function PermissionMatrix({
  catalog,
  value = {},
  onChange,
  disabled = false,
  // Shown instead of the grid when the role already holds everything.
  fullAccess = false
}) {
  const modules = React.useMemo(
    () => (catalog?.modules ?? []).filter((m) => !m.restricted),
    [catalog]
  );
  const actions = catalog?.actions ?? [];

  const groups = React.useMemo(() => {
    const out = [];
    for (const m of modules) {
      const g = out.find((x) => x.title === m.group);
      if (g) g.modules.push(m);
      else out.push({ title: m.group, modules: [m] });
    }
    return out;
  }, [modules]);

  if (fullAccess) {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-success/30 bg-success/5 p-5">
        <ShieldCheck size={20} className="mt-0.5 shrink-0 text-success" />
        <div className="text-sm">
          <p className="font-semibold text-charcoal">Full access to every module</p>
          <p className="mt-1 text-warmbrown/80">
            Super Admin and Admin are deliberately identical and always hold every
            module, setting and report — including User Management, Roles &amp;
            Permissions and Settings, which no other role can be granted. There is
            nothing to configure here.
          </p>
        </div>
      </div>
    );
  }

  if (!catalog) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-border bg-surface p-6 text-sm text-muted">
        <Loader2 size={16} className="animate-spin" /> Loading permissions…
      </div>
    );
  }

  const granted = (mod, action) => (value?.[mod] ?? []).includes(action);

  function setModule(mod, next) {
    const out = { ...value };
    const cleaned = withView(next);
    if (cleaned.length) out[mod] = cleaned;
    else delete out[mod];
    onChange(out);
  }

  function toggle(mod, action) {
    if (disabled) return;
    const current = value?.[mod] ?? [];
    // Clearing View clears the whole row: you can't edit what you can't open.
    if (action === "view" && current.includes("view")) return setModule(mod, []);
    setModule(
      mod,
      current.includes(action) ? current.filter((a) => a !== action) : [...current, action]
    );
  }

  function toggleRow(mod, allActions) {
    if (disabled) return;
    const current = value?.[mod] ?? [];
    setModule(mod, current.length === allActions.length ? [] : [...allActions]);
  }

  // Column header checkbox: grant this action everywhere it exists, or nowhere.
  function toggleColumn(action) {
    if (disabled) return;
    const applicable = modules.filter((m) => m.actions.includes(action));
    const all = applicable.every((m) => granted(m.key, action));
    const out = { ...value };
    for (const m of applicable) {
      const current = out[m.key] ?? [];
      const next = all
        ? current.filter((a) => a !== action)
        : withView([...new Set([...current, action])]);
      if (next.length) out[m.key] = next;
      else delete out[m.key];
    }
    onChange(out);
  }

  const totalGranted = Object.values(value ?? {}).reduce((n, a) => n + a.length, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-warmbrown/80">
          Tick what this role may do in each module.{" "}
          <span className="text-muted">
            Create, Edit, Delete and Export always include View.
          </span>
        </p>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-beige px-3 py-1 text-xs font-semibold text-warmbrown tabular-nums">
            {totalGranted} granted
          </span>
          {!disabled && totalGranted > 0 && (
            <button
              type="button"
              onClick={() => onChange({})}
              className="text-xs font-medium text-muted underline-offset-2 hover:text-brand hover:underline">
              Clear all
            </button>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-surface">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-border bg-beige/30 text-xs uppercase tracking-wider text-muted">
                <th className="px-4 py-3 text-left font-semibold">Module</th>
                {actions.map((a) => (
                  <th key={a.key} className="px-3 py-3 text-center font-semibold">
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => toggleColumn(a.key)}
                      title={`Toggle ${a.label} for every module`}
                      className="uppercase tracking-wider transition-colors hover:text-brand disabled:cursor-not-allowed disabled:hover:text-muted">
                      {a.label}
                    </button>
                  </th>
                ))}
                <th className="px-3 py-3 text-center font-semibold">All</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {groups.map((g) => (
                <React.Fragment key={g.title}>
                  <tr className="bg-ivory/60">
                    <td
                      colSpan={actions.length + 2}
                      className="px-4 py-2 text-[0.65rem] font-semibold uppercase tracking-wider text-muted">
                      {g.title}
                    </td>
                  </tr>
                  {g.modules.map((m) => {
                    const rowAll = (value?.[m.key] ?? []).length === m.actions.length;
                    return (
                      <tr key={m.key} className="hover:bg-beige/30">
                        <td className="px-4 py-2.5 font-medium text-charcoal">{m.label}</td>
                        {actions.map((a) => (
                          <td key={a.key} className="px-3 py-2.5 text-center">
                            {m.actions.includes(a.key) ? (
                              <Box
                                checked={granted(m.key, a.key)}
                                disabled={disabled}
                                label={`${a.label} ${m.label}`}
                                onClick={() => toggle(m.key, a.key)}
                              />
                            ) : (
                              <Minus
                                size={14}
                                aria-label={`${m.label} has no ${a.label} action`}
                                className="mx-auto text-border"
                              />
                            )}
                          </td>
                        ))}
                        <td className="px-3 py-2.5 text-center">
                          <Box
                            checked={rowAll}
                            disabled={disabled}
                            label={`All actions on ${m.label}`}
                            onClick={() => toggleRow(m.key, m.actions)}
                          />
                        </td>
                      </tr>
                    );
                  })}
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <p className="text-xs text-muted">
        User Management, Roles &amp; Permissions and Settings aren't listed: they
        belong to Super Admin and Admin only and can't be granted to any other
        role.
      </p>
    </div>
  );
}

function Box({ checked, onClick, disabled, label }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "mx-auto flex h-5 w-5 items-center justify-center rounded-md border transition-colors",
        checked
          ? "border-brand bg-brand text-white"
          : "border-border bg-ivory hover:border-brand",
        disabled && "cursor-not-allowed opacity-50 hover:border-border"
      )}>
      {checked && <Check size={13} strokeWidth={3} />}
    </button>
  );
}
