"use client";

// Storefront shopper API: accounts, checkout and order tracking.
//
// Separate from src/lib/api.js (the admin console client) on purpose: this
// sends the *shopper's* token, never the staff one, and never redirects to
// /admin/login. Responses come back camelCased. The backend reads request
// bodies from params[:data], so every body is wrapped in { data: … }.
import { API_BASE, toCamel } from "@/lib/api-shared";
import { useCustomer } from "@/store/customer";

async function request(path, { method = "GET", data, auth = false } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (auth) {
    const token = useCustomer.getState().token;
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: data === undefined ? undefined : JSON.stringify({ data }),
    cache: "no-store"
  });

  let json = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON error page */
  }

  if (!res.ok || json?.status === "error") {
    // An expired or revoked session: forget it so the UI asks to sign in.
    if (auth && res.status === 401) useCustomer.getState().signOut();
    const err = new Error(describe(json?.data) || json?.message || `Request failed (${res.status})`);
    err.status = res.status;
    err.fields = json?.data && typeof json.data === "object" ? json.data : null;
    throw err;
  }
  return toCamel(json.data);
}

function describe(data) {
  if (!data) return null;
  if (typeof data === "string") return data;
  if (typeof data === "object") return Object.values(data).flat().join(" · ");
  return null;
}

// ── Account ────────────────────────────────────────────────────────────────
export const registerAccount = (form) => request("/account/register", { method: "POST", data: form });
export const loginAccount = (email, password) =>
  request("/account/login", { method: "POST", data: { email, password } });
export const requestPasswordReset = (email) =>
  request("/account/forgot-password", { method: "POST", data: { email } });
export const resetPassword = (token, password) =>
  request("/account/reset-password", { method: "POST", data: { token, password } });
export const fetchMyOrders = () => request("/account/orders", { auth: true });
export const fetchMyOrder = (code) =>
  request(`/account/orders/${encodeURIComponent(code)}`, { auth: true });

// ── Checkout ───────────────────────────────────────────────────────────────
// items: [{ slug, qty }], shipping: { name, phone, address, city, state, pincode }
export const createPaymentOrder = (items, shipping) =>
  request("/checkout/create-order", { method: "POST", auth: true, data: { items, shipping } });
export const verifyPayment = (payload) =>
  request("/checkout/verify", { method: "POST", data: payload });

// Confirmation-page lookup — needs the secret token from the success URL.
export const fetchOrder = (code, token) =>
  request(`/checkout/order?${new URLSearchParams({ code, token })}`);
