"use client";

import * as React from "react";
import Link from "next/link";
import { Search, Trash2, PhoneCall, MessagesSquare, Loader2, Package, ArrowLeft } from "lucide-react";
import { listEntity, removeEntity } from "@/lib/api";
import { useCan } from "@/store/admin-auth";
import { cn } from "@/lib/utils";

// What shoppers asked the website's AI assistant. Each row is one chat;
// "Wants a call back" ones also appear under Leads with the shopper's phone.
export default function AdminChats() {
  const can = useCan();
  const [rows, setRows] = React.useState([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [onlyHandoff, setOnlyHandoff] = React.useState(false);
  const [selectedId, setSelectedId] = React.useState(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setRows(await listEntity("chats", { search: search.trim() || undefined, handoff: onlyHandoff || undefined }));
    } catch (e) {
      setError(e.message || "Couldn't load chats.");
    } finally {
      setLoading(false);
    }
  }, [search, onlyHandoff]);

  React.useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const selected = rows.find((r) => r.id === selectedId) ?? null;

  async function remove(id) {
    if (!window.confirm("Delete this chat transcript?")) return;
    try {
      await removeEntity("chats", id);
      setRows((r) => r.filter((x) => x.id !== id));
      setSelectedId(null);
    } catch (e) {
      setError(e.message || "Couldn't delete.");
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold text-charcoal sm:text-3xl">AI Chats</h1>
        <p className="mt-1 max-w-3xl text-sm text-warmbrown/75">
          Conversations shoppers had with the website's chat assistant. Chats marked
          <span className="font-semibold text-brand"> Call back</span> also created a lead under Leads with the shopper's phone number.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search questions or customer names…"
            className="w-full rounded-xl border border-border bg-surface py-2.5 pl-9 pr-3 text-sm outline-none focus:border-brand" />
        </div>
        <label className="flex items-center gap-2 text-sm text-charcoal">
          <input type="checkbox" checked={onlyHandoff} onChange={(e) => setOnlyHandoff(e.target.checked)} className="accent-brand" />
          Only call-back requests
        </label>
      </div>

      {error && <p className="rounded-xl bg-brand/5 px-4 py-3 text-sm text-brand">{error}</p>}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {/* List (hidden on phones while a chat is open) */}
        <div className={cn("overflow-hidden rounded-2xl border border-border bg-surface", selected && "hidden lg:block")}>
          {loading ?
          <p className="flex items-center justify-center gap-2 py-16 text-sm text-muted"><Loader2 size={16} className="animate-spin" /> Loading…</p> :
          rows.length === 0 ?
          <p className="flex flex-col items-center gap-2 py-16 text-center text-sm text-muted">
              <MessagesSquare size={28} /> No chats yet.
            </p> :

          <ul className="max-h-[70vh] divide-y divide-border overflow-y-auto">
              {rows.map((r) =>
            <li key={r.id}>
                  <button
                onClick={() => setSelectedId(r.id)}
                className={cn("w-full px-4 py-3 text-left transition-colors hover:bg-beige/50", r.id === selectedId && "bg-brand-50")}>

                    <span className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-charcoal">{r.customerName || "Guest"}</span>
                      <span className="shrink-0 text-xs text-muted">{when(r.updatedAt)}</span>
                    </span>
                    <span className="mt-0.5 line-clamp-2 block text-sm text-warmbrown/80">{r.firstMessage || "—"}</span>
                    <span className="mt-1.5 flex items-center gap-2 text-xs text-muted">
                      {r.messageCount} messages
                      {r.handoff &&
                  <span className="flex items-center gap-1 rounded-full bg-brand/10 px-2 py-0.5 font-semibold text-brand">
                          <PhoneCall size={11} /> Call back
                        </span>
                  }
                    </span>
                  </button>
                </li>
            )}
            </ul>
          }
        </div>

        {/* Transcript */}
        <div className={cn("rounded-2xl border border-border bg-surface", !selected && "hidden lg:block")}>
          {!selected ?
          <p className="flex h-full min-h-60 items-center justify-center p-8 text-sm text-muted">Select a chat to read it.</p> :

          <div className="flex h-full flex-col">
              <div className="flex items-center gap-3 border-b border-border px-4 py-3">
                <button onClick={() => setSelectedId(null)} className="rounded-full p-1 hover:bg-beige lg:hidden" aria-label="Back to list">
                  <ArrowLeft size={18} />
                </button>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-charcoal">{selected.customerName || "Guest"}</p>
                  <p className="text-xs text-muted">Started {when(selected.createdAt)} · last message {when(selected.updatedAt)}</p>
                </div>
                {can("chats", "delete") &&
              <button onClick={() => remove(selected.id)} className="rounded-full p-2 text-muted hover:bg-brand/10 hover:text-brand" aria-label="Delete chat">
                    <Trash2 size={17} />
                  </button>
              }
              </div>
              <div className="max-h-[65vh] flex-1 space-y-3 overflow-y-auto bg-ivory p-4">
                {(selected.messages || []).map((m, i) =>
              <div key={i} className={cn("max-w-[85%]", m.role === "user" && "ml-auto")}>
                    {m.content &&
                <p className={cn(
                  "whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm",
                  m.role === "user" ? "bg-brand text-white" : "bg-surface text-charcoal shadow-sm"
                )}>
                        {m.content}
                      </p>
                }
                    {(m.products?.length > 0 || m.orders?.length > 0) &&
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {(m.products || []).map((slug) =>
                  <Link key={slug} href={`/products/${slug}`} target="_blank" className="rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs text-warmbrown hover:border-brand hover:text-brand">
                            {slug}
                          </Link>
                  )}
                        {(m.orders || []).map((code) =>
                  <span key={code} className="flex items-center gap-1 rounded-full border border-border bg-surface px-2.5 py-0.5 text-xs text-warmbrown">
                            <Package size={11} /> {code}
                          </span>
                  )}
                      </div>
                }
                  </div>
              )}
              </div>
            </div>
          }
        </div>
      </div>
    </div>);

}

function when(value) {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
}
