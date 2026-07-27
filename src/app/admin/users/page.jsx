"use client";

import * as React from "react";
import { ShieldCheck, SlidersHorizontal } from "lucide-react";
import { EntityManager } from "@/components/admin/entity-manager";
import { PermissionMatrix, usePermissionCatalog } from "@/components/admin/permission-matrix";
import { useAdminAuth } from "@/store/admin-auth";
import { useAdminData } from "@/store/admin-data";
import { useMounted } from "@/lib/use-mounted";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------------------
// User Management.
//
// Reachable only by Super Admin and Admin, which the API enforces by marking
// `users` a restricted module — no permission map can grant it.
//
// Each account gets a role, and optionally a custom permission set that
// overrides that role for this one person. Leaving the override off (the
// normal case) means the account tracks its role, so re-permissioning the role
// reaches everyone who holds it.
// ---------------------------------------------------------------------------

export default function AdminUsers() {
  const mounted = useMounted();
  const { user } = useAdminAuth();
  const { data, load } = useAdminData();
  const { catalog } = usePermissionCatalog();

  const roles = data.roles ?? [];

  // The Role dropdown is built from the live roles list, so a role added on the
  // Roles & Permissions page is assignable here immediately.
  React.useEffect(() => {
    if (mounted) load("roles");
  }, [mounted, load]);

  if (!mounted) return null;

  const assignable = roles.filter((r) => r.status !== "Disabled");
  const roleById = Object.fromEntries(roles.map((r) => [String(r.id), r]));

  return (
    <EntityManager
      entity="users"
      title="User Management"
      singular="User"
      wide
      description="Create staff accounts, assign a role, and activate or deactivate access."
      toolbar={
      <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4 text-sm">
          <ShieldCheck size={18} className="mt-0.5 shrink-0 text-success" />
          <p className="text-warmbrown/80">
            Super Admin and Admin have identical, unrestricted access. Every other
            role sees only what its permissions allow — edit those on{" "}
            <a href="/admin/roles" className="font-medium text-brand hover:underline">
              Roles &amp; Permissions
            </a>
            , or override them for one person below.
          </p>
        </div>
      }
      // You can see your own row but not edit or delete it — the API refuses to
      // let anyone deactivate, delete or re-role the account they're signed in
      // to, so offering the buttons would only produce an error.
      canModify={(r) => r.id !== user?.id}
      lockedHint="This is you"
      columns={[
      { key: "name", label: "Name" },
      { key: "email", label: "Email" },
      {
        key: "role",
        label: "Role",
        render: (r) =>
        <span className="flex items-center gap-1.5">
              {r.roleName ?? roleById[String(r.role)]?.name ?? "—"}
              {r.fullAccess &&
          <ShieldCheck size={13} className="text-success" title="Full access" />
          }
              {r.customPermissions &&
          <SlidersHorizontal size={13} className="text-brand" title="Custom permissions" />
          }
            </span>

      },
      {
        key: "status",
        label: "Status",
        render: (r) =>
        <span
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold",
            r.status === "Disabled" ? "bg-beige text-warmbrown" : "bg-success/10 text-success"
          )}>
              {r.status}
            </span>

      }]
      }
      fields={[
      { name: "name", label: "Name", required: true },
      { name: "email", label: "Email", required: true },
      {
        name: "role",
        label: "Role",
        type: "select",
        required: true,
        placeholder: "Choose a role…",
        options: assignable.map((r) => ({
          value: r.id,
          label: r.fullAccess ? `${r.name} — full access` : r.name
        })),
        hint: "Super Admin and Admin both hold every module."
      },
      { name: "status", label: "Status", type: "select", options: ["Active", "Disabled"] },
      {
        name: "password",
        label: "Password",
        type: "text",
        placeholder: "Set / reset password",
        full: true,
        hint: "Leave blank when editing to keep the current password."
      },
      {
        name: "permissions",
        label: "Custom permissions",
        type: "custom",
        full: true,
        defaultValue: null,
        render: ({ value, onChange, values }) =>
        <PermissionsOverride
          value={value}
          onChange={onChange}
          catalog={catalog}
          role={roleById[String(values.role)]} />

      }]
      } />);

}

// The per-user override. Off by default: the account simply follows its role.
// Switching it on seeds the grid from the role's own permissions so the admin
// starts from what the person has today, not from an empty grid.
function PermissionsOverride({ value, onChange, catalog, role }) {
  const enabled = value !== null && value !== undefined;
  const fullAccess = !!role?.fullAccess;

  // Switching the role to Super Admin / Admin makes any override meaningless,
  // and the API rejects one outright — drop it rather than submit a doomed form.
  React.useEffect(() => {
    if (fullAccess && enabled) onChange(null);
  }, [fullAccess, enabled, onChange]);

  if (fullAccess) {
    return (
      <div className="rounded-2xl border border-success/30 bg-success/5 p-4 text-sm">
        <p className="font-medium text-charcoal">
          {role?.name} already has full access to every module.
        </p>
        <p className="mt-1 text-warmbrown/80">
          There is nothing to override — this account will hold everything.
        </p>
      </div>);

  }

  return (
    <div className="space-y-3">
      <label className="flex items-start gap-3 rounded-2xl border border-border bg-surface p-4">
        <input
          type="checkbox"
          checked={enabled}
          onChange={(e) => onChange(e.target.checked ? { ...(role?.permissions ?? {}) } : null)}
          className="mt-0.5 h-4 w-4 accent-brand" />

        <span className="text-sm">
          <span className="block font-medium text-charcoal">
            Give this user their own permissions
          </span>
          <span className="mt-0.5 block text-warmbrown/70">
            {enabled ?
            "This account no longer follows its role — changes to the role won't reach it." :
            role ?
            `Currently follows the ${role.name} role. Tick to set an exception for this person only.` :
            "Choose a role first."}
          </span>
        </span>
      </label>

      {enabled &&
      <PermissionMatrix catalog={catalog} value={value ?? {}} onChange={onChange} />
      }
    </div>);

}
