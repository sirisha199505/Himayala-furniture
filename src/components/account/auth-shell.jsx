"use client";

import * as React from "react";
import { Container } from "@/components/layout/container";
import { cn } from "@/lib/utils";

// Shared frame + inputs for the sign-in / register / reset pages.

export function AuthShell({ title, subtitle, children, footer }) {
  return (
    <Container className="py-8 sm:py-12">
      <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8">
        <h1 className="font-display text-2xl font-bold text-charcoal sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-2 text-sm text-warmbrown/75">{subtitle}</p>}
        <div className="mt-6">{children}</div>
        {footer && <div className="mt-6 border-t border-border pt-5 text-center text-sm text-warmbrown/80">{footer}</div>}
      </div>
    </Container>);

}

export function TextField({ label, name, error, className, ...props }) {
  return (
    <div className={className}>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-charcoal">
        {label}
      </label>
      <input
        id={name}
        name={name}
        required
        aria-invalid={error ? true : undefined}
        {...props}
        className={cn(
          "w-full rounded-xl border bg-ivory px-4 py-2.5 text-sm outline-none focus:border-brand",
          error ? "border-brand" : "border-border"
        )} />

      {error && <p className="mt-1 text-xs text-brand">{error}</p>}
    </div>);

}

export function FormError({ children }) {
  if (!children) return null;
  return (
    <div role="alert" className="mb-4 rounded-xl border border-brand/30 bg-brand/5 px-4 py-3 text-sm text-brand">
      {children}
    </div>);

}

// Only same-site paths are honoured, so ?next= can't bounce a shopper off-site.
export function safeNext(value, fallback = "/account") {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : fallback;
}
