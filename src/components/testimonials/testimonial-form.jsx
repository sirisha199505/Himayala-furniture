"use client";

import * as React from "react";
import { Star, Loader2, Check } from "lucide-react";
import { createTestimonial } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const ROLES = [
"Homeowner",
"Business Owner",
"Interior Designer",
"Architect",
"Other"];


const MAX_QUOTE = 1200;

// Mirrors the API's own error copy so a rejected submission reads the same way
// on both sides. See App::Services::Testimonials#public_create.
const MESSAGES = {
  invalid: "Please add your name and a few words about your experience.",
  failed: "Something went wrong. Please try again."
};

export function TestimonialForm() {
  const [values, setValues] = React.useState({
    name: "",
    role: "",
    location: "",
    email: "",
    quote: ""
  });
  const [rating, setRating] = React.useState(5);
  const [hover, setHover] = React.useState(0);
  const [status, setStatus] = React.useState("idle"); // idle | loading | done | invalid | failed

  const set = (key) => (e) => {
    setValues((v) => ({ ...v, [key]: e.target.value }));
    if (MESSAGES[status]) setStatus("idle");
  };

  async function onSubmit(e) {
    e.preventDefault();
    const name = values.name.trim();
    const quote = values.quote.trim();
    if (!name || quote.length < 10) {
      setStatus("invalid");
      return;
    }

    setStatus("loading");
    try {
      await createTestimonial({
        name,
        role: values.role.trim(),
        location: values.location.trim(),
        email: values.email.trim(),
        quote,
        rating
      });
      setStatus("done");
    } catch (err) {
      console.error("Testimonial submission failed:", err);
      setStatus("failed");
    }
  }

  if (status === "done") {
    return (
      <div className="rounded-3xl border border-success/30 bg-success/5 p-8 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/15">
          <Check size={22} className="text-success" />
        </span>
        <h3 className="mt-4 font-display text-xl font-semibold text-charcoal">
          Thank you for writing to us
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
          Your testimonial has been sent to our team. Once we've read it, it
          will appear on this page and on our home page.
        </p>
      </div>);

  }

  const busy = status === "loading";

  return (
    <form
      onSubmit={onSubmit}
      aria-label="Write a testimonial"
      className="rounded-3xl border border-border bg-surface p-6 sm:p-8">

      <h3 className="font-display text-xl font-semibold text-charcoal sm:text-2xl">
        Write your testimonial
      </h3>
      <p className="mt-1.5 text-sm text-muted">
        Tell us how the furniture worked out. We read every one before it goes
        on the site.
      </p>

      {/* Rating */}
      <fieldset className="mt-6">
        <legend className="text-sm font-medium text-charcoal">Your rating</legend>
        <div className="mt-2 flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) =>
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            aria-label={`${n} star${n > 1 ? "s" : ""}`}
            aria-pressed={rating === n}
            className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand">

              <Star
              size={26}
              className={cn(
                "transition-colors",
                n <= (hover || rating) ?
                "fill-bronze text-bronze" :
                "fill-transparent text-charcoal/25"
              )} />

            </button>
          )}
          <span className="ml-2 text-sm text-muted">{hover || rating} of 5</span>
        </div>
      </fieldset>

      {/* Their words */}
      <div className="mt-6">
        <label htmlFor="t-quote" className="text-sm font-medium text-charcoal">
          Your experience <span className="text-brand">*</span>
        </label>
        <textarea
          id="t-quote"
          rows={5}
          required
          maxLength={MAX_QUOTE}
          value={values.quote}
          onChange={set("quote")}
          placeholder="What did you buy, and how has it been?"
          className="mt-2 w-full resize-y rounded-2xl border border-border bg-white px-4 py-3 text-sm text-charcoal outline-none placeholder:text-muted/70 focus:border-brand" />

        <p className="mt-1 text-right text-xs text-muted">
          {values.quote.length}/{MAX_QUOTE}
        </p>
      </div>

      <div className="mt-2 grid gap-4 sm:grid-cols-2">
        <Field
          id="t-name"
          label="Your name"
          required
          value={values.name}
          onChange={set("name")}
          placeholder="Ananya Reddy" />

        <div>
          <label htmlFor="t-role" className="text-sm font-medium text-charcoal">
            You are a
          </label>
          <select
            id="t-role"
            value={values.role}
            onChange={set("role")}
            className="mt-2 w-full rounded-full border border-border bg-white px-4 py-2.5 text-sm text-charcoal outline-none focus:border-brand">

            <option value="">Prefer not to say</option>
            {ROLES.map((r) =>
            <option key={r} value={r}>{r}</option>
            )}
          </select>
        </div>
        <Field
          id="t-location"
          label="City"
          value={values.location}
          onChange={set("location")}
          placeholder="Hyderabad" />

        <Field
          id="t-email"
          label="Email"
          type="email"
          value={values.email}
          onChange={set("email")}
          placeholder="you@example.com"
          hint="Only so we can reach you — never shown on the site." />

      </div>

      {MESSAGES[status] &&
      <p className="mt-4 text-sm text-red-600">{MESSAGES[status]}</p>
      }

      <Button type="submit" size="lg" disabled={busy} className="mt-6">
        {busy ?
        <>
            <Loader2 size={18} className="animate-spin" /> Sending…
          </> :

        "Submit testimonial"
        }
      </Button>
    </form>);

}

function Field({ id, label, hint, required, ...props }) {
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium text-charcoal">
        {label} {required && <span className="text-brand">*</span>}
      </label>
      <input
        id={id}
        required={required}
        {...props}
        className="mt-2 w-full rounded-full border border-border bg-white px-4 py-2.5 text-sm text-charcoal outline-none placeholder:text-muted/70 focus:border-brand" />

      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
    </div>);

}
