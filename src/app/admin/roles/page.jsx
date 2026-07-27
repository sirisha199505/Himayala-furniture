"use client";

import * as React from "react";
import { Plus, ShieldCheck, Lock, Trash2, Users as UsersIcon, Loader2, Check } from "lucide-react";
import { useAdminData } from "@/store/admin-data";
import { useCan } from "@/store/admin-auth";
import { useMounted } from "@/lib/use-mounted";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { PermissionMatrix, usePermissionCatalog } from "@/components/admin/permission-matrix";

// ---------------------------------------------------------------------------
// Roles & Permissions.
//
// The list on the left, the checkbox matrix on the right: pick a role, tick
// what it may do, save. Super Admin and Admin are shown but not editable —
// they hold everything by definition, and the API rejects an attempt to narrow
// them, so an editable grid would be a lie.
//
// Restricted modules (User Management, Roles & Permissions, Settings) never
// appear in the matrix. They are reachable only by a full-access role, which is
// what stops "configure permissions" from becoming a way to mint a second
// Super Admin.
// ---------------------------------------------------------------------------

export default function AdminRoles() {
  const mounted = useMounted();
  const can = useCan();
  const { data, load, add, update, remove, loading, error } = useAdminData();
  const { catalog, error: catalogError } = usePermissionCatalog();

  const roles = data.roles ?? [];
  const [selectedId, setSelectedId] = React.useState(null);
  const [draft, setDraft] = React.useState({});
  const [dirty, setDirty] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [formError, setFormError] = React.useState("");
  const [creating, setCreating] = React.useState(false);
  const [confirmDelete, setConfirmDelete] = React.useState(null);

  const mayCreate = can("roles", "create");
  const mayEdit = can("roles", "edit");
  const mayDelete = can("roles", "delete");

  React.useEffect(() => {
    if (mounted) load("roles");
  }, [mounted, load]);

  // Select the first role once the list arrives, and keep the working copy in
  // step when the selection changes or the list reloads after a save.
  const selected = roles.find((r) => r.id === selectedId) ?? roles[0] ?? null;

  React.useEffect(() => {
    if (selected && selected.id !== selectedId) setSelectedId(selected.id);
  }, [selected, selectedId]);

  React.useEffect(() => {
    setDraft(selected?.permissions ?? {});
    setDirty(false);
    setFormError("");
  }, [selected?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!mounted) return null;

  async function save() {
    if (!selected) return;
    setSaving(true);
    setFormError("");
    const res = await update("roles", selected.id, { permissions: draft });
    setSaving(false);
    if (res?.ok) {
      setDirty(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } else {
      setFormError(res?.error || "Couldn't save these permissions.");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold text-charcoal">Roles &amp; Permissions</h1>
          <p className="mt-1 text-warmbrown/70">
            Choose a role, then tick the modules and actions it may use. Changes
            apply to everyone holding that role on their next page load.
          </p>
        </div>
        {mayCreate &&
        <Button onClick={() => setCreating(true)}>
            <Plus size={18} /> Add Role
          </Button>
        }
      </div>

      {(error || catalogError) &&
      <div className="rounded-xl border border-brand/30 bg-brand/5 px-4 py-3 text-sm text-brand">
          {error || catalogError}
        </div>
      }

      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        {/* Role list */}
        <div className="space-y-2">
          {loading?.roles && roles.length === 0 &&
          <div className="flex items-center gap-2 rounded-2xl border border-border bg-surface p-5 text-sm text-muted">
              <Loader2 size={16} className="animate-spin" /> Loading roles…
            </div>
          }
          {roles.map((role) =>
          <button
            key={role.id}
            onClick={() => setSelectedId(role.id)}
            className={cn(
              "w-full rounded-2xl border p-4 text-left transition-colors",
              role.id === selected?.id ?
              "border-brand bg-brand/5" :
              "border-border bg-surface hover:border-brand/50"
            )}>

              <div className="flex items-start justify-between gap-2">
                <span className="font-semibold text-charcoal">{role.name}</span>
                {role.fullAccess ?
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-success" title="Full access" /> :
              role.system ?
              <Lock size={14} className="mt-0.5 shrink-0 text-muted" title="Built-in role" /> :
              null}
              </div>
              {role.description &&
            <p className="mt-1 line-clamp-2 text-xs text-warmbrown/70">{role.description}</p>
            }
              <div className="mt-2 flex items-center gap-3 text-xs text-muted">
                <span className="flex items-center gap-1">
                  <UsersIcon size={12} /> {role.userCount ?? 0}
                </span>
                <span>
                  {role.fullAccess ?
                "All modules" :
                `${Object.keys(role.permissions ?? {}).length} module(s)`}
                </span>
                {role.status === "Disabled" &&
              <span className="rounded-full bg-beige px-2 py-0.5 font-medium text-warmbrown">Disabled</span>
              }
              </div>
            </button>
          )}
        </div>

        {/* Matrix */}
        <div className="space-y-4">
          {selected ?
          <>
              <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-surface p-5">
                <div>
                  <h2 className="font-display text-xl font-semibold text-charcoal">{selected.name}</h2>
                  <p className="mt-0.5 text-sm text-warmbrown/70">
                    {selected.description || "No description."}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {selected.userCount ?? 0} user(s) hold this role
                    {selected.system ? " · built-in" : ""}
                  </p>
                </div>
                {mayDelete && !selected.system &&
              <button
                onClick={() => setConfirmDelete(selected)}
                className="flex items-center gap-1.5 rounded-full border border-border px-3 py-2 text-sm font-medium text-muted hover:border-brand hover:text-brand">

                    <Trash2 size={15} /> Delete role
                  </button>
              }
              </div>

              {formError &&
            <div className="rounded-xl border border-brand/30 bg-brand/5 px-4 py-3 text-sm text-brand">
                  {formError}
                </div>
            }

              <PermissionMatrix
              catalog={catalog}
              fullAccess={selected.fullAccess}
              disabled={!mayEdit}
              value={draft}
              onChange={(v) => {setDraft(v);setDirty(true);}} />


              {!selected.fullAccess && mayEdit &&
            <div className="flex items-center gap-3">
                  <Button onClick={save} disabled={!dirty || saving}>
                    {saving ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />}
                    {saving ? "Saving…" : "Save permissions"}
                  </Button>
                  {dirty && !saving &&
              <button
                onClick={() => {setDraft(selected.permissions ?? {});setDirty(false);}}
                className="text-sm font-medium text-muted hover:text-brand">
                      Discard changes
                    </button>
              }
                  {saved &&
              <span className="flex items-center gap-1.5 text-sm font-medium text-success">
                      <Check size={16} /> Saved
                    </span>
              }
                </div>
            }
            </> :
          !loading?.roles &&
          <div className="rounded-2xl border border-border bg-surface p-10 text-center text-muted">
              No roles found.
            </div>
          }
        </div>
      </div>

      <NewRoleDialog
        open={creating}
        catalog={catalog}
        onClose={() => setCreating(false)}
        onCreate={async (payload) => {
          const res = await add("roles", payload);
          if (res?.ok) {
            setCreating(false);
            setSelectedId(res.record?.id ?? null);
          }
          return res;
        }} />


      <Dialog open={!!confirmDelete} onOpenChange={(o) => !o && setConfirmDelete(null)}>
        <DialogContent className="max-w-sm">
          <DialogTitle className="text-xl font-semibold">
            Delete {confirmDelete?.name}?
          </DialogTitle>
          <p className="mt-2 text-warmbrown/80">
            {(confirmDelete?.userCount ?? 0) > 0 ?
            `${confirmDelete?.userCount} user(s) still hold this role. Move them to another role first — the server will refuse otherwise.` :
            "This role will be removed. Anyone assigned it later will need a new role."}
          </p>
          <div className="mt-5 flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              className="flex-1 !bg-brand hover:!bg-brand-dark"
              onClick={async () => {
                const role = confirmDelete;
                setConfirmDelete(null);
                const res = await remove("roles", role.id);
                if (res?.ok) setSelectedId(null);
              }}>

              Delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>);

}

function NewRoleDialog({ open, onClose, onCreate, catalog }) {
  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [permissions, setPermissions] = React.useState({});
  const [error, setError] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setName("");
    setDescription("");
    setPermissions({});
    setError("");
  }, [open]);

  async function submit(e) {
    e.preventDefault();
    if (!name.trim()) return setError("Give the role a name.");
    setSaving(true);
    setError("");
    const res = await onCreate({ name: name.trim(), description, permissions });
    setSaving(false);
    if (!res?.ok) setError(res?.error || "Couldn't create this role.");
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogTitle className="text-2xl font-semibold">Add Role</DialogTitle>
        {error &&
        <div className="mt-4 rounded-xl border border-brand/30 bg-brand/5 px-4 py-3 text-sm text-brand">
            {error}
          </div>
        }
        <form onSubmit={submit} className="mt-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-charcoal">
                Role Name <span className="text-brand">*</span>
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Regional Manager"
                className="w-full rounded-xl border border-border bg-ivory px-4 py-2.5 text-sm outline-none focus:border-brand" />

            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-charcoal">Description</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="What this role is responsible for"
                className="w-full rounded-xl border border-border bg-ivory px-4 py-2.5 text-sm outline-none focus:border-brand" />

            </div>
          </div>

          <PermissionMatrix catalog={catalog} value={permissions} onChange={setPermissions} />

          <div className="flex gap-3">
            <Button type="button" variant="outline" className="flex-1" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1" disabled={saving}>
              {saving ? "Creating…" : "Add Role"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>);

}
