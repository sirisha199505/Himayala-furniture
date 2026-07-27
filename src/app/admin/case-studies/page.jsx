"use client";

import { EntityManager } from "@/components/admin/entity-manager";

export default function AdminCaseStudies() {
  return (
    <EntityManager
      entity="caseStudies"
      title="Case Studies"
      singular="Case Study"
      wide
      description="Showcase completed projects with requirements, solutions and outcomes."
      columns={[
      { key: "cover", label: "Cover", image: true },
      { key: "title", label: "Title" },
      { key: "client", label: "Client" },
      { key: "location", label: "Location" },
      { key: "category", label: "Category" }]
      }
      fields={[
      { name: "title", label: "Title", required: true, full: true },
      { name: "client", label: "Client" },
      { name: "location", label: "Location" },
      { name: "category", label: "Category", type: "select", options: ["Residential", "Commercial"] },
      { name: "cover", label: "Cover Image URL", type: "image", full: true },
      {
        name: "summary",
        label: "Summary",
        type: "textarea",
        hint: "Used as the card teaser on the Case Studies page and as this page's Google description — it doesn't appear on the page itself."
      },
      { name: "requirement", label: "Client Requirement", type: "textarea" },
      { name: "solution", label: "Solution", type: "textarea" },
      { name: "outcome", label: "Outcome", type: "textarea" },
      { name: "challenges", label: "Challenges (comma separated)", type: "tags", full: true },
      { name: "furnitureUsed", label: "Furniture Used (comma separated)", type: "tags", full: true },
      {
        name: "stats",
        label: "Key Figures",
        type: "stats",
        full: true,
        hint: "The row of large numbers under the hero image. Leave empty to hide that band entirely."
      }]
      } />);

}
