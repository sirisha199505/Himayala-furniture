"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthShell, TextField, FormError, safeNext } from "@/components/account/auth-shell";
import { registerAccount } from "@/lib/shop-api";
import { PHONE_INPUT_PROPS } from "@/lib/utils";
import { useCustomer } from "@/store/customer";

function RegisterForm() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));
  const signIn = useCustomer((s) => s.signIn);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [fields, setFields] = React.useState({});

  async function onSubmit(e) {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget));
    setBusy(true);
    setError("");
    setFields({});
    try {
      signIn(await registerAccount(form));
      router.replace(next);
    } catch (err) {
      // Field-level messages go under their inputs; anything else on top.
      if (err.fields) setFields(err.fields);
      else setError(err.message);
      setBusy(false);
    }
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Save your details for checkout and follow every order to your door."
      footer={<>Already have an account? <Link href={`/account/login?next=${encodeURIComponent(next)}`} className="font-semibold text-brand hover:underline">Sign in</Link></>}>

      <form onSubmit={onSubmit} className="space-y-4">
        <FormError>{error}</FormError>
        <TextField label="Full name" name="name" autoComplete="name" error={fields.name} />
        <TextField label="Email" name="email" type="email" autoComplete="email" error={fields.email} />
        <TextField label="Mobile number" name="phone" placeholder="10-digit mobile number" {...PHONE_INPUT_PROPS} error={fields.phone} />
        <TextField label="Password" name="password" type="password" minLength={8} autoComplete="new-password" placeholder="At least 8 characters" error={fields.password} />
        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? <><Loader2 className="animate-spin" size={18} /> Creating account…</> : "Create account"}
        </Button>
      </form>
    </AuthShell>);

}

export default function RegisterPage() {
  return (
    <React.Suspense fallback={null}>
      <RegisterForm />
    </React.Suspense>);

}
