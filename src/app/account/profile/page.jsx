"use client";

import Link from "next/link";
import { AccountShell } from "@/components/account/account-shell";
import { useRequireCustomer } from "@/components/account/use-require-customer";

export default function ProfilePage() {
  const customer = useRequireCustomer();
  if (!customer) return null;

  const rows = [
  ["Full name", customer.name],
  ["Email", customer.email],
  ["Mobile number", customer.phone],
  ["Customer since", customer.since]];


  return (
    <AccountShell customer={customer} title="My Profile">
      <dl className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
        {rows.map(([label, value]) =>
        <div key={label} className="grid grid-cols-1 gap-1 px-5 py-4 sm:grid-cols-3">
            <dt className="text-sm text-warmbrown/70">{label}</dt>
            <dd className="text-sm font-medium text-charcoal sm:col-span-2">{value || "—"}</dd>
          </div>
        )}
      </dl>
      <p className="mt-4 text-sm text-warmbrown/75">
        Want to change your password?{" "}
        <Link href="/account/forgot-password" className="font-semibold text-brand hover:underline">
          Send me a reset link
        </Link>
      </p>
    </AccountShell>);

}
