"use client";

import { EntityManager } from "@/components/admin/entity-manager";
import { useAdminAuth } from "@/store/admin-auth";
import { useMounted } from "@/lib/use-mounted";

export default function AdminUsers() {
  const mounted = useMounted();
  const { user } = useAdminAuth();

  if (!mounted) return null;

  // Admins manage Admin accounts only. They can see Super Admin rows (useful
  // context — who to ask for a settings change) but can't edit or delete them,
  // and "Super Admin" isn't offered in the Role dropdown, so an Admin can't
  // promote themselves. The API rejects both regardless of what the UI allows.
  const isSuper = user?.role === "super";

  return (
    <EntityManager
      entity="users"
      title="User Management"
      singular="User"
      description={
      isSuper ?
      "Manage admin users and their roles." :
      "Manage Admin accounts. Super Admin accounts can only be changed by a Super Admin."
      }
      canModify={(r) => isSuper || r.role !== "super"}
      lockedHint="Super Admin"
      columns={[
      { key: "name", label: "Name" },
      { key: "email", label: "Email" },
      {
        key: "role",
        label: "Role",
        render: (r) => r.role === "super" ? "Super Admin" : "Admin"
      },
      { key: "status", label: "Status" }]
      }
      fields={[
      { name: "name", label: "Name", required: true },
      { name: "email", label: "Email", required: true },
      {
        name: "role",
        label: "Role",
        type: "select",
        options: isSuper ? ["super", "admin"] : ["admin"],
        required: true,
        hint: isSuper ? undefined : "Only a Super Admin can grant the Super Admin role."
      },
      { name: "status", label: "Status", type: "select", options: ["Active", "Disabled"] },
      { name: "password", label: "Password", type: "text", placeholder: "Set / reset password", full: true }]
      } />);

}
