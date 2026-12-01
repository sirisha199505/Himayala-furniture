"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthShell, TextField, FormError } from "@/components/account/auth-shell";
import { resetPassword } from "@/lib/shop-api";
import { useCustomer } from "@/store/customer";

function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") || "";
  const signIn = useCustomer((s) => s.signIn);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  async function onSubmit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (f.get("password") !== f.get("confirm")) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      signIn(await resetPassword(token, f.get("password")));
      router.replace("/account");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Choose a new password"
      footer={<Link href="/account/forgot-password" className="font-semibold text-brand hover:underline">Request a new link</Link>}>

      <form onSubmit={onSubmit} className="space-y-4">
        <FormError>{!token ? "This reset link is incomplete. Please request a new one." : error}</FormError>
        <TextField label="New password" name="password" type="password" minLength={8} autoComplete="new-password" placeholder="At least 8 characters" />
        <TextField label="Confirm password" name="confirm" type="password" minLength={8} autoComplete="new-password" />
        <Button type="submit" size="lg" className="w-full" disabled={busy || !token}>
          {busy ? <><Loader2 className="animate-spin" size={18} /> Saving…</> : "Save password & sign in"}
        </Button>
      </form>
    </AuthShell>);

}

export default function ResetPasswordPage() {
  return (
    <React.Suspense fallback={null}>
      <ResetForm />
    </React.Suspense>);

}
