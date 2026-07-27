"use client";

import * as React from "react";
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { apiLogin, getMyInfo } from "@/lib/api";

// ---------------------------------------------------------------------------
// Admin identity + permissions.
//
// The permission map held here is a *cache for rendering* — it decides which
// menus, pages and buttons the console draws. It is never the thing that keeps
// anyone out: every endpoint re-checks the same permission server-side and
// answers 403 regardless of what the browser believes (see App::Permissions and
// Routes#permit! in the API). Tampering with sessionStorage therefore reveals
// empty screens that immediately error, not data.
//
// The map is refreshed from /me/info on every admin page load, so a role change
// or a revoked permission lands on the user's next navigation rather than at
// their next sign-in.
// ---------------------------------------------------------------------------

// Modules a permission map can never grant — the API marks them `restricted`
// and admits only a full-access role. Mirrored here so the console doesn't draw
// a menu item that would 403 the moment it was clicked.
const RESTRICTED_MODULES = ["users", "roles", "settings"];

export function hasPermission(user, permissions, module, action = "view") {
  if (!user) return false;
  if (user.fullAccess) return true;
  if (RESTRICTED_MODULES.includes(module)) return false;
  return (permissions?.[module] ?? []).includes(action);
}

export const useAdminAuth = create()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      permissions: {},
      // Has a /me/info round-trip completed since this tab loaded? The shell
      // waits for it before deciding a page is forbidden, so a slow API can't
      // flash "Access restricted" at someone who does have access.
      synced: false,

      login: async (email, password) => {
        try {
          const { token, info } = await apiLogin(email.trim(), password);
          set({
            token,
            synced: true,
            permissions: info.permissions ?? {},
            user: {
              id: info.id,
              name: info.full_name || info.name || info.email,
              email: info.email,
              roleId: info.role,
              roleName: info.role_name || "Staff",
              roleSlug: info.role_slug,
              fullAccess: !!info.full_access
            }
          });
          return { ok: true };
        } catch (e) {
          return { ok: false, error: e?.message || "Invalid email or password." };
        }
      },

      // Re-read identity + permissions from the server.
      refresh: async () => {
        if (!get().token) return;
        try {
          const me = await getMyInfo();
          const user = {
            id: me.id,
            name: me.name,
            email: me.email,
            roleId: me.roleId,
            roleName: me.roleName || "Staff",
            roleSlug: me.roleSlug,
            fullAccess: me.fullAccess
          };
          const prev = get();
          // This runs on every navigation. Replacing the objects each time
          // would hand every `useCan()` consumer a new identity and re-trigger
          // their effects (re-fetching lists, re-fetching analytics) on a page
          // where nothing actually changed — so only write when it did.
          const changed =
            !prev.synced ||
            JSON.stringify(prev.user) !== JSON.stringify(user) ||
            JSON.stringify(prev.permissions) !== JSON.stringify(me.permissions ?? {});

          if (changed) set({ synced: true, permissions: me.permissions ?? {}, user });
        } catch (e) {
          // A 401 means the account was deactivated or the session expired;
          // api.js has already redirected to the login screen. Anything else
          // (API asleep, network blip) must not wipe a working session — keep
          // the cached map and let the next navigation try again.
          if (e?.status === 401) set({ user: null, token: null, permissions: {}, synced: false });
        }
      },

      logout: () => set({ user: null, token: null, permissions: {}, synced: false }),

      can: (module, action = "view") =>
        hasPermission(get().user, get().permissions, module, action)
    }),
    {
      name: "hfm-admin-auth",
      // sessionStorage = the admin session is cleared when the tab/browser is
      // closed, so reopening the site requires logging in again.
      storage: createJSONStorage(() =>
        typeof window !== "undefined" ? window.sessionStorage : undefined
      ),
      // `synced` describes this tab's lifetime, not the stored session.
      partialize: (s) => ({ user: s.user, token: s.token, permissions: s.permissions })
    }
  )
);

// Hook form for components: `const can = useCan(); can("orders", "delete")`.
// Subscribes to user + permissions so a refresh re-renders the caller.
export function useCan() {
  const user = useAdminAuth((s) => s.user);
  const permissions = useAdminAuth((s) => s.permissions);
  return React.useCallback(
    (module, action = "view") => hasPermission(user, permissions, module, action),
    [user, permissions]
  );
}

export const ACTION_LABELS = {
  view: "View",
  create: "Create",
  edit: "Edit",
  delete: "Delete",
  export: "Export"
};
