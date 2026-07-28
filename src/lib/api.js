"use client";

// ---------------------------------------------------------------------------
// Backend API client for the Himalayan Furniture Mart admin console.
// Talks to the Roda/Ruby API. Handles auth token, the {data:{…}} envelope the
// backend expects, and camelCase (frontend) <-> snake_case (DB) conversion.
// ---------------------------------------------------------------------------

// API_BASE and the case converters live in `api-shared.js` (NOT a client
// module) so server components can use them too — importing them from here
// would hand the server a client reference that throws when called.
// Re-exported for the many client modules that already import them from here.
export { API_BASE, toSnake, toCamel } from "@/lib/api-shared";

import { API_BASE, toSnake, toCamel } from "@/lib/api-shared";

const AUTH_STORAGE_KEY = "hfm-admin-auth";

// --- token helpers (read straight from the persisted zustand store) ---------
export function getToken() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw)?.state?.token ?? null;
  } catch {
    return null;
  }
}

// --- core request -----------------------------------------------------------
export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

async function request(method, path, { body, query } = {}) {
  const token = getToken();
  let url = `${API_BASE}${path}`;
  if (query) {
    const qs = new URLSearchParams(
      Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== "")
    ).toString();
    if (qs) url += `?${qs}`;
  }

  const res = await fetch(url, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    // Backend reads the payload from params[:data]
    body: body !== undefined ? JSON.stringify({ data: body }) : undefined,
    cache: "no-store"
  });

  if (res.status === 401 && typeof window !== "undefined") {
    // Session expired / invalid — bounce to login.
    try {
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {}
    if (!window.location.pathname.startsWith("/admin/login")) {
      window.location.href = "/admin/login";
    }
    throw new ApiError("Unauthorized", 401, null);
  }

  let json = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON response */
  }

  if (!res.ok || (json && json.status === "error")) {
    const msg =
      (json && (json.message || describeErrors(json.data))) ||
      `Request failed (${res.status})`;
    throw new ApiError(msg, res.status, json?.data);
  }

  return json;
}

function describeErrors(data) {
  if (!data) return null;
  if (typeof data === "string") return data;
  if (typeof data === "object") {
    return Object.entries(data)
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.join(", ") : v}`)
      .join(" · ");
  }
  return null;
}

// --- auth -------------------------------------------------------------------
export async function apiLogin(email, password) {
  const json = await request("POST", "/login", { body: { email, password } });
  return { token: json.data.token, info: json.data.info };
}

// ---------------------------------------------------------------------------
// Entity registry: maps a frontend entity key to its REST path plus optional
// inbound/outbound transforms for entities whose shape differs from the DB.
// ---------------------------------------------------------------------------
// A permission map is keyed by module ("case-studies", "orders", …). Those keys
// are values as far as the API is concerned, not field names, so they must
// survive the camelCase<->snake_case conversion untouched. Today none of them
// contain an underscore or a capital, so convertKeys would leave them alone
// anyway — this lifts the map out of the conversion so that stays true when
// someone adds a module named `purchase_orders`.
function preservingPermissions(payload, original) {
  if (original?.permissions === undefined) return payload;
  return { ...payload, permissions: original.permissions };
}

// Same idea on the way back: keep the server's permission map exactly as sent.
function fromApi(e, row) {
  const camel = preservingPermissions(toCamel(row), row);
  return e.transform?.in ? e.transform.in(camel) : camel;
}

const usersTransform = {
  out: (r) => {
    const out = { ...r };
    if (r.name !== undefined) out.full_name = r.name;
    delete out.name;
    // `role` is a roles.id. Roles are rows now, so there is no fixed table of
    // names to map through — the form supplies the id it was given by /roles.
    if (r.role !== undefined && r.role !== "") out.role = Number(r.role);
    if (r.status !== undefined) out.active = r.status !== "Disabled";
    delete out.status;
    if (out.password === "" || out.password == null) delete out.password;
    return out;
  },
  in: (r) => ({
    ...r,
    name: r.fullName ?? r.full_name ?? r.name,
    role: r.role,
    roleName: r.roleName,
    // The API always sends the *effective* map (what this account can actually
    // do, role or override). The edit form needs the narrower question — does
    // this account have an override at all? — so `permissions` is null unless
    // one is set, and the resolved map keeps its own key for display.
    effectivePermissions: r.permissions ?? {},
    permissions: r.customPermissions ? r.permissions ?? {} : null,
    status: r.active === false ? "Disabled" : "Active"
  })
};

const rolesTransform = {
  out: (r) => {
    const out = { ...r };
    if (r.status !== undefined) out.active = r.status !== "Disabled";
    delete out.status;
    return out;
  },
  in: (r) => ({ ...r, status: r.active === false ? "Disabled" : "Active" })
};

export const ENTITIES = {
  products: { path: "/products" },
  categories: { path: "/categories" },
  gallery: { path: "/gallery" },
  faqs: { path: "/faqs" },
  locations: { path: "/locations" },
  collections: { path: "/collections" },
  blogs: { path: "/blogs" },
  caseStudies: { path: "/case-studies" },
  stories: { path: "/stories" },
  testimonials: { path: "/testimonials" },
  seo: { path: "/seo" },
  leads: { path: "/leads" },
  orders: { path: "/orders" },
  customers: { path: "/customers" },
  inventory: { path: "/inventory" },
  users: { path: "/users", transform: usersTransform },
  roles: { path: "/roles", transform: rolesTransform }
};

// The permission module each entity belongs to. The admin console asks
// `can(module, action)` before it renders a button, and the API asks the same
// question again before it acts — see App::Permissions on the backend.
export const ENTITY_MODULE = {
  products: "products",
  categories: "categories",
  gallery: "gallery",
  faqs: "faqs",
  locations: "locations",
  collections: "collections",
  blogs: "blogs",
  caseStudies: "case-studies",
  stories: "stories",
  testimonials: "testimonials",
  seo: "seo",
  leads: "leads",
  orders: "orders",
  customers: "customers",
  inventory: "inventory",
  users: "users",
  roles: "roles"
};

function entity(key) {
  const e = ENTITIES[key];
  if (!e) throw new ApiError(`Unknown entity: ${key}`, 0, null);
  return e;
}

// --- entity CRUD ------------------------------------------------------------
export async function listEntity(key, query) {
  const e = entity(key);
  const json = await request("GET", e.path, { query });
  const rows = Array.isArray(json.data) ? json.data : [];
  return rows.map((row) => fromApi(e, row));
}

export async function createEntity(key, record) {
  const e = entity(key);
  const payload = e.transform?.out ? e.transform.out(record) : record;
  const json = await request("POST", e.path, {
    body: preservingPermissions(toSnake(payload), payload)
  });
  return fromApi(e, json.data);
}

export async function updateEntity(key, id, patch) {
  const e = entity(key);
  const payload = e.transform?.out ? e.transform.out(patch) : patch;
  const json = await request("PUT", `${e.path}/${id}`, {
    body: preservingPermissions(toSnake(payload), payload)
  });
  return fromApi(e, json.data);
}

export async function removeEntity(key, id) {
  const e = entity(key);
  await request("DELETE", `${e.path}/${id}`);
  return true;
}

// --- public storefront enquiry (no auth) -----------------------------------
// Creates a lead from an Enquire Now / Book Consultation / Contact submission
// so it shows up under Admin → Leads.
export async function createEnquiry(payload) {
  const json = await request("POST", "/public/leads", { body: toSnake(payload) });
  return toCamel(json.data);
}

// A visitor writing their own testimonial. The API forces it unapproved, so
// nothing here reaches the storefront until an admin publishes it.
export async function createTestimonial(payload) {
  const json = await request("POST", "/public/testimonials", { body: toSnake(payload) });
  return toCamel(json.data);
}

// --- RBAC -------------------------------------------------------------------

// The signed-in user's identity AND their effective permissions. Fetched on
// every admin page load rather than read from the login response, so a role
// change or a revoked permission takes effect on the user's next navigation
// instead of at their next sign-in.
export async function getMyInfo() {
  const json = await request("GET", "/me/info");
  const d = json.data ?? {};
  return {
    id: d.id,
    name: d.full_name || d.email,
    email: d.email,
    roleId: d.role,
    roleName: d.role_name,
    roleSlug: d.role_slug,
    fullAccess: !!d.full_access,
    customPermissions: !!d.custom_permissions,
    // Deliberately NOT run through toCamel — see preservingPermissions.
    permissions: d.permissions ?? {}
  };
}

// The module/action catalogue the permission matrix renders from. Served by the
// backend so a new module appears in the UI without a frontend change.
export async function getPermissionCatalog() {
  const json = await request("GET", "/roles/catalog");
  return json.data ?? { actions: [], modules: [] };
}

// --- SEO --------------------------------------------------------------------
// The pages whose search listing can be edited, each flagged with whether it
// already has an entry. Served by the backend (App::Seo::PAGES) so the dropdown
// can only ever offer routes that actually exist.
export async function getSeoPages() {
  const json = await request("GET", "/seo/pages");
  return (json.data ?? []).map(toCamel);
}

// --- CSV export -------------------------------------------------------------
// Hits the entity's /export endpoint, which the API gates on the `export`
// permission. Doing it server-side (rather than serialising rows the browser
// already holds) is what makes Export a real, enforceable grant.
// `query` carries whatever filters the screen has applied, so the CSV matches
// the rows the admin is looking at rather than the whole table.
export async function exportEntity(key, query) {
  const e = entity(key);
  const token = getToken();
  let url = `${API_BASE}${e.path}/export`;
  if (query) {
    const qs = new URLSearchParams(
      Object.entries(query).filter(([, v]) => v !== undefined && v !== null && v !== "")
    ).toString();
    if (qs) url += `?${qs}`;
  }

  const res = await fetch(url, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
    cache: "no-store"
  });

  if (!res.ok) {
    let message = `Export failed (${res.status})`;
    try {
      const json = await res.json();
      message = json?.message || describeErrors(json?.data) || message;
    } catch {
      /* non-JSON error body */
    }
    throw new ApiError(message, res.status, null);
  }

  const blob = await res.blob();
  const name =
    res.headers.get("Content-Disposition")?.match(/filename="?([^"]+)"?/)?.[1] ||
    `${key}.csv`;

  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(objectUrl);
  return name;
}

// --- misc read-only endpoints ----------------------------------------------
export async function getAnalytics() {
  const json = await request("GET", "/analytics");
  return toCamel(json.data);
}

export async function getSettings() {
  const json = await request("GET", "/settings");
  return toCamel(json.data);
}

export async function saveSettings(patch) {
  const json = await request("PUT", "/settings", { body: toSnake(patch) });
  return toCamel(json.data);
}
