"use client";

import { create } from "zustand";

// Open/closed state of the AI chat panel, so any "Chat with us" button on
// the site can open the one floating widget.
export const useChat = create((set) => ({
  open: false,
  setOpen: (open) => set({ open })
}));
