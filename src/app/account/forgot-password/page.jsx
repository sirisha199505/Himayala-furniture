"use client";

import * as React from "react";
import Link from "next/link";
import { Loader2, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AuthShell, TextField, FormError } from "@/components/account/auth-shell";
import { requestPasswordReset } from "@/lib/shop-api";

export default function ForgotPasswordPage() {
  const [state, setState] = React.useState("idle"); // idle | busy | sent
  const [error, setError] = React.useState("");

  async function onSubmit(e) {
    e.preventDefault();
    setState("busy");
    setError("");
    try {
      await requestPasswordReset(new FormData(e.currentTarget).get("email"));
      setState("sent");
    } catch (err) {
      setError(err.message);
      setState("idle");
    }
  }

  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter the email you registered with and we'll send you a reset link."
      footer={<Link href="/account/login" className="font-semibold text-brand hover:underline">Back to sign in</Link>}>

      {state === "sent" ?
      <div className="flex items-start gap-3 rounded-xl bg-success/10 p-4 text-sm text-charcoal">
          <MailCheck className="mt-0.5 shrink-0 text-success" size={20} />
          If an account exists for that email, a reset link is on its way. It works for 2 hours.
        </div> :

      <form onSubmit={onSubmit} className="space-y-4">
          <FormError>{error}</FormError>
          <TextField label="Email" name="email" type="email" autoComplete="email" />
          <Button type="submit" size="lg" className="w-full" disabled={state === "busy"}>
            {state === "busy" ? <><Loader2 className="animate-spin" size={18} /> Sending…</> : "Send reset link"}
          </Button>
        </form>
      }
    </AuthShell>);

}
