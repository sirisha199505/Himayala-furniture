"use client";

import { EntityManager } from "@/components/admin/entity-manager";
import { StatusPill } from "@/components/admin/status-pill";

export default function AdminTestimonials() {
  return (
    <EntityManager
      entity="testimonials"
      title="Testimonials"
      singular="Testimonial"
      description="What customers say about you, shown in the carousel on the home page and on the /testimonials page. Anyone can submit one from the website — those arrive as Pending and stay hidden until you approve them. Testimonials you add here are published straight away."
      columns={[
      { key: "name", label: "Name" },
      {
        key: "rating",
        label: "Rating",
        render: (r) => <span className="whitespace-nowrap">{"★".repeat(Number(r.rating) || 0)}</span>
      },
      {
        key: "quote",
        label: "Testimonial",
        render: (r) =>
        <span className="line-clamp-2 text-charcoal">{r.quote || "—"}</span>

      },
      {
        key: "role",
        label: "Who",
        render: (r) =>
        <span className="text-muted">
            {[r.role, r.location].filter(Boolean).join(" · ") || "—"}
          </span>

      },
      {
        key: "approved",
        label: "Published",
        render: (r) =>
        r.approved ?
        <StatusPill className="bg-success/10 text-success">Published</StatusPill> :
        <StatusPill className="bg-amber-100 text-amber-700">Pending</StatusPill>

      },
      { key: "createdAt", label: "Received", render: (r) => String(r.createdAt || "").slice(0, 10) }]
      }
      filters={[
      {
        key: "approved",
        label: "Status",
        options: [
        { value: true, label: "Published" },
        { value: false, label: "Pending review" }]

      }]
      }
      fields={[
      { name: "name", label: "Name", required: true },
      { name: "rating", label: "Rating (1–5)", type: "number", min: 1, max: 5, step: 1 },
      {
        name: "quote",
        label: "Testimonial",
        type: "textarea",
        required: true,
        full: true,
        hint: "Their words. Keep it in first person — it's shown in quote marks."
      },
      { name: "role", label: "Role", placeholder: "Homeowner / Business Owner / Interior Designer" },
      { name: "location", label: "City", placeholder: "Hyderabad" },
      {
        name: "email",
        label: "Email",
        type: "email",
        hint: "Only for your follow-up — never shown on the website."
      },
      {
        name: "approved",
        label: "Published",
        type: "boolean",
        defaultValue: true,
        hint: "Set to No to hide it from the website while you decide."
      },
      {
        name: "video",
        label: "Has a video?",
        type: "boolean",
        hint: "Shows a small Video badge next to their name."
      },
      {
        name: "sortOrder",
        label: "Sort order",
        type: "number",
        min: 0,
        step: 1,
        hint: "Higher numbers appear first. Leave at 0 for newest-first."
      }]
      } />);

}
