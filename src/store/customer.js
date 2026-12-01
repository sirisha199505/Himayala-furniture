"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";

// The signed-in shopper. Persisted so a refresh keeps them signed in; the
// API rejects an expired token with 401 and shop-api.js signs out on that.
export const useCustomer = create()(
  persist(
    (set) => ({
      token: null,
      customer: null,
      signIn: ({ token, customer }) => set({ token, customer }),
      signOut: () => set({ token: null, customer: null })
    }),
    { name: "hfm-customer" }
  )
);
