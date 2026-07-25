// ---------------------------------------------------------------------------
// Environment-agnostic API helpers — usable from BOTH server and client code.
//
// ⚠️ This file must NEVER be marked "use client" and must not import anything
// that is. `src/lib/api.js` is a client module ("use client"), so a Server
// Component that imports a helper from it receives a client *reference* rather
// than the function itself; calling it throws at render time. That is exactly
// how the storefront silently served stale static content for days: the throw
// landed in fetchPublic()'s catch in catalog.js, which returned the static
// fallback. Keep shared, dependency-free helpers here; api.js re-exports them
// so existing client imports keep working.
// ---------------------------------------------------------------------------

export const API_BASE =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:9292/api").replace(/\/$/, "");

// --- case conversion (frontend camelCase <-> DB snake_case) -----------------
const toSnakeKey = (k) => k.replace(/[A-Z]/g, (m) => "_" + m.toLowerCase());
const toCamelKey = (k) => k.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());

function convertKeys(value, keyFn) {
  if (Array.isArray(value)) return value.map((v) => convertKeys(v, keyFn));
  if (value && typeof value === "object" && value.constructor === Object) {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[keyFn(k)] = convertKeys(v, keyFn);
    return out;
  }
  return value;
}

export const toSnake = (obj) => convertKeys(obj, toSnakeKey);
export const toCamel = (obj) => convertKeys(obj, toCamelKey);
