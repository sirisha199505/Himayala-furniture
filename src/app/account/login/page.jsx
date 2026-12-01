"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthShell, TextField, FormError, safeNext } from "@/components/account/auth-shell";
import { loginAccount } from "@/lib/shop-api";
import { useCustomer } from "@/store/customer";

function LoginForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const signIn = useCustomer((s) => s.signIn);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  async function onSubmit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      signIn(await loginAccount(f.get("email"), f.get("password")));
      router.replace(next);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const registerHref = `/account/register${next !== "/account" ? `?next=${encodeURIComponent(next)}` : ""}`;

  return (
    <AuthShell
      title="Sign in"
      subtitle="Sign in to check out faster and track your orders."
      footer={<>New here? <Link href={registerHref} className="font-semibold text-brand hover:underline">Create an account</Link></>}>

      <form onSubmit={onSubmit} className="space-y-4">
        <FormError>{error}</FormError>
        <TextField label="Email" name="email" type="email" autoComplete="email" />
        <TextField label="Password" name="password" type="password" autoComplete="current-password" />
        <div className="text-right">
          <Link href="/account/forgot-password" className="text-sm text-warmbrown/80 hover:text-brand">
            Forgot your password?
          </Link>
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? <><Loader2 className="animate-spin" size={18} /> Signing in…</> : "Sign in"}
        </Button>
      </form>
    </AuthShell>);

}

export default function LoginPage() {
  return (
    <React.Suspense fallback={null}>
      <LoginForm />
    </React.Suspense>);

}
