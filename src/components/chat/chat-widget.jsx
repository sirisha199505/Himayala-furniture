"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Send, X, Loader2, ShoppingBag, Check, Package, LogIn, PhoneCall, RotateCcw, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { OrderTimeline } from "@/components/account/order-tracking";
import { useChat } from "@/store/chat";
import { useCart } from "@/store/cart";
import { useCustomer } from "@/store/customer";
import { cn, formatPrice } from "@/lib/utils";

const GREETING = {
  role: "assistant",
  parts: [{
    kind: "text",
    text: "Hi! I'm the Himalayan Furniture Mart assistant. I can help you find furniture, track your order, or connect you with our team."
  }]
};

// Shortcut buttons, like the ones on delivery and shopping apps' help chats.
const QUICK_REPLIES = [
{ label: "Track my order", message: "Where is my order?" },
{ label: "Find a product", message: "Help me find furniture for my home." },
{ label: "Delivery & warranty", message: "What are your delivery, warranty and return terms?" },
{ label: "Talk to a person", message: "I'd like to talk to a person from your team." }];


const SESSION_KEY = "hfm-chat-session";
const UNAVAILABLE = "Sorry, chat is unavailable right now. Please call us or use the Contact page.";
const NOT_CONFIGURED = "Our chat assistant isn't switched on yet. Please call us or use the Contact page — we're happy to help.";

// One id per browser tab's conversation, so the transcript in Admin → AI
// Chats grows as one thread. Storage can be unavailable (private mode).
function newSessionId() {
  return (crypto.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`).replace(/[^A-Za-z0-9_-]/g, "");
}
function loadSessionId() {
  try {
    const saved = sessionStorage.getItem(SESSION_KEY);
    if (saved) return saved;
    const id = newSessionId();
    sessionStorage.setItem(SESSION_KEY, id);
    return id;
  } catch {
    return newSessionId();
  }
}

// What the server needs from the conversation: the text, plus which cards
// were shown so the assistant knows what's on the shopper's screen.
function toHistory(messages) {
  return messages.slice(1).map((m) => {
    if (m.role === "user") return { role: "user", content: m.content };
    const text = m.parts.filter((p) => p.kind === "text").map((p) => p.text).join("\n\n").trim();
    const products = m.parts.filter((p) => p.kind === "products").flatMap((p) => p.products.map((x) => x.slug));
    const orders = m.parts.flatMap((p) => p.kind === "orders" ? p.orders.map((o) => o.code) : p.kind === "order" ? [p.order.code] : []);
    return { role: "assistant", content: text, products, orders };
  });
}

// Add a streamed event to the reply being built: text joins the current
// bubble, anything else becomes a card and the next text starts a new bubble.
function addEvent(parts, event) {
  if (event.type === "text") {
    const last = parts.at(-1);
    if (last?.kind === "text") return [...parts.slice(0, -1), { kind: "text", text: last.text + event.text }];
    return [...parts, { kind: "text", text: event.text }];
  }
  if (["products", "orders", "order", "signin", "handoff"].includes(event.type)) {
    const { type, ...rest } = event;
    return [...parts, { kind: type, ...rest }];
  }
  return parts;
}

export function ChatPanel() {
  const { open, setOpen } = useChat();
  const [messages, setMessages] = React.useState([GREETING]);
  const [input, setInput] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const sessionRef = React.useRef(null);
  const listRef = React.useRef(null);

  React.useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  function startOver() {
    setMessages([GREETING]);
    sessionRef.current = newSessionId();
    try {
      sessionStorage.setItem(SESSION_KEY, sessionRef.current);
    } catch {
      /* storage unavailable */
    }
  }

  async function send(text) {
    const content = text.trim();
    if (!content || busy) return;
    sessionRef.current ??= loadSessionId();
    const history = [...messages, { role: "user", content }];
    setMessages([...history, { role: "assistant", parts: [], streaming: true }]);
    setInput("");
    setBusy(true);

    const update = (fn) =>
    setMessages((m) => [...m.slice(0, -1), { ...m.at(-1), parts: fn(m.at(-1).parts) }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: toHistory(history),
          sessionId: sessionRef.current,
          customerToken: useCustomer.getState().token
        })
      });
      if (res.status === 503) {
        update((parts) => addEvent(parts, { type: "text", text: NOT_CONFIGURED }));
        return;
      }
      if (!res.ok || !res.body) throw new Error();
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop();
        for (const line of lines) {
          if (!line.trim()) continue;
          try {
            const event = JSON.parse(line);
            update((parts) => addEvent(parts, event));
          } catch {
            /* ignore a malformed line */
          }
        }
      }
    } catch {
      update((parts) => addEvent(parts, { type: "text", text: UNAVAILABLE }));
    } finally {
      // Never leave an empty bubble behind, whatever happened above.
      setMessages((m) => {
        const last = m.at(-1);
        const empty = !last.parts.some((p) => p.kind !== "text" || p.text.trim());
        return [...m.slice(0, -1), { ...last, parts: empty ? [{ kind: "text", text: UNAVAILABLE }] : last.parts, streaming: false }];
      });
      setBusy(false);
    }
  }

  return (
    <AnimatePresence>
      {open &&
      <motion.section
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 16, scale: 0.98 }}
        transition={{ duration: 0.18 }}
        aria-label="Chat with our assistant"
        className="fixed inset-x-2 bottom-24 z-50 flex max-h-[min(640px,75svh)] flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-elevated sm:inset-x-auto sm:right-6 sm:w-[400px]">

          <header className="flex items-center gap-3 bg-charcoal px-4 py-3 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand">
              <Bot size={18} />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-semibold">Shopping Assistant</span>
              <span className="flex items-center gap-1.5 text-xs text-white/70">
                <span className="h-1.5 w-1.5 rounded-full bg-success" /> Online · replies instantly
              </span>
            </span>
            {messages.length > 1 &&
          <button onClick={startOver} disabled={busy} aria-label="Start a new chat" title="Start a new chat" className="rounded-full p-1.5 hover:bg-white/10 disabled:opacity-40">
                <RotateCcw size={16} />
              </button>
          }
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-full p-1.5 hover:bg-white/10">
              <X size={18} />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-ivory px-3 py-4" aria-live="polite">
            {messages.map((m, i) =>
          m.role === "user" ?
          <Bubble key={i} mine>{m.content}</Bubble> :
          <AssistantMessage key={i} message={m} onSend={send} />
          )}
          </div>

          {!busy &&
        <div className="flex gap-2 overflow-x-auto border-t border-border bg-surface px-3 pt-2.5 no-scrollbar">
              {QUICK_REPLIES.map((q) =>
          <button
            key={q.label}
            onClick={() => send(q.message)}
            className="shrink-0 rounded-full border border-brand/30 bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand transition-colors hover:bg-brand hover:text-white">

                  {q.label}
                </button>
          )}
            </div>
        }

          <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className={cn("flex items-center gap-2 bg-surface p-3", busy && "border-t border-border")}>

            <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={1000}
            placeholder="Type your question…"
            aria-label="Your message"
            className="flex-1 rounded-full border border-border bg-ivory px-4 py-2 text-sm outline-none focus:border-brand" />

            <button
            type="submit"
            disabled={busy || !input.trim()}
            aria-label="Send"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white disabled:opacity-40">

              {busy ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
            </button>
          </form>
        </motion.section>
      }
    </AnimatePresence>);

}

function Bubble({ mine = false, children }) {
  return (
    <div
      className={cn(
        "w-fit max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
        mine ? "ml-auto rounded-br-sm bg-brand text-white" : "rounded-bl-sm bg-surface text-charcoal shadow-sm"
      )}>
      {children}
    </div>);

}

function AssistantMessage({ message, onSend }) {
  const parts = message.parts;
  if (!parts.length) {
    return (
      <Bubble>
        <span className="flex gap-1 py-1" aria-label="Typing">
          {[0, 1, 2].map((d) =>
          <span key={d} className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted" style={{ animationDelay: `${d * 150}ms` }} />
          )}
        </span>
      </Bubble>);

  }
  return (
    <div className="space-y-2">
      {parts.map((p, i) => {
        switch (p.kind) {
          case "text":
            return p.text.trim() ? <Bubble key={i}><RichText text={p.text.trim()} /></Bubble> : null;
          case "products":
            return <ProductCards key={i} products={p.products} />;
          case "orders":
            return <OrderList key={i} orders={p.orders} onTrack={(code) => onSend(`Track order ${code}`)} />;
          case "order":
            return <OrderCard key={i} order={p.order} />;
          case "signin":
            return <SignInCard key={i} />;
          case "handoff":
            return (
              <div key={i} className="flex items-start gap-2 rounded-xl border border-success/30 bg-success/5 px-3 py-2.5 text-sm text-charcoal">
                <PhoneCall size={16} className="mt-0.5 shrink-0 text-success" />
                Request sent — our team will call you back shortly.
              </div>);

          default:
            return null;
        }
      })}
    </div>);

}

// **bold** and site paths (/products/…, /account…) from the reply.
function RichText({ text }) {
  return text.split(/(\*\*[^*\n]+\*\*|\/products\/[a-z0-9-]+|\/account[a-z0-9/-]*)/g).map((part, i) => {
    if (/^\*\*.+\*\*$/.test(part)) return <strong key={i}>{part.slice(2, -2)}</strong>;
    if (part.startsWith("/products/") || part.startsWith("/account")) {
      return (
        <Link key={i} href={part} className="font-medium text-brand underline underline-offset-2">
          {part.startsWith("/account") ? "My Account" : "view product"}
        </Link>);

    }
    return part;
  });
}

function ProductCards({ products }) {
  return (
    <div className="-mx-3 flex snap-x gap-2.5 overflow-x-auto px-3 pb-1 no-scrollbar">
      {products.map((p) => <MiniProduct key={p.slug} product={p} />)}
    </div>);

}

function MiniProduct({ product }) {
  const add = useCart((s) => s.add);
  const [added, setAdded] = React.useState(false);
  const discount = product.mrp > product.price;
  return (
    <div className="flex w-40 shrink-0 snap-start flex-col overflow-hidden rounded-xl border border-border bg-surface">
      <Link href={`/products/${product.slug}`} className="relative block aspect-square bg-beige">
        {product.image &&
        <Image src={product.image} alt={product.name} fill sizes="160px" quality={85} className="object-cover" />
        }
      </Link>
      <div className="flex flex-1 flex-col p-2.5">
        <Link href={`/products/${product.slug}`} className="line-clamp-2 text-xs font-medium leading-snug text-charcoal hover:text-brand">
          {product.name}
        </Link>
        <p className="mt-1 text-sm">
          <span className="font-semibold text-brand">{formatPrice(product.price)}</span>
          {discount && <span className="ml-1.5 text-xs text-muted line-through">{formatPrice(product.mrp)}</span>}
        </p>
        <button
          disabled={!product.inStock}
          onClick={() => {
            add(product.slug, 1);
            setAdded(true);
            setTimeout(() => setAdded(false), 1800);
          }}
          className="mt-2 flex items-center justify-center gap-1.5 rounded-full bg-brand py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-dark disabled:bg-muted">

          {!product.inStock ? "Out of stock" : added ? <><Check size={14} /> Added</> : <><ShoppingBag size={14} /> Add to Cart</>}
        </button>
      </div>
    </div>);

}

const STATUS_COLOR = {
  Delivered: "bg-success/10 text-success",
  "Out for Delivery": "bg-brand/10 text-brand",
  "In Production": "bg-bronze/15 text-walnut",
  Processing: "bg-amber-100 text-amber-700",
  Cancelled: "bg-beige text-warmbrown"
};

function StatusTag({ status }) {
  return (
    <span className={cn("rounded-full px-2 py-0.5 text-[11px] font-semibold", STATUS_COLOR[status] ?? "bg-beige text-warmbrown")}>
      {status}
    </span>);

}

function OrderList({ orders, onTrack }) {
  return (
    <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
      {orders.map((o) =>
      <button
        key={o.code}
        onClick={() => onTrack(o.code)}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-beige/50">

          <Package size={18} className="shrink-0 text-brand" />
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="text-sm font-semibold text-charcoal">{o.code}</span>
              <StatusTag status={o.status} />
            </span>
            <span className="block truncate text-xs text-warmbrown/75">
              {o.firstItem || `${o.items} item(s)`} · {formatPrice(Number(o.total) || 0)}
            </span>
          </span>
          <ChevronRight size={16} className="shrink-0 text-muted" />
        </button>
      )}
    </div>);

}

function OrderCard({ order }) {
  const items = order.lineItems || [];
  return (
    <div className="rounded-xl border border-border bg-surface p-3">
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-charcoal">Order {order.code}</span>
        <StatusTag status={order.status} />
      </div>
      <OrderTimeline tracking={order.tracking} />
      {items.length > 0 &&
      <p className="mt-3 line-clamp-2 text-xs text-warmbrown/80">
          {items.map((li) => `${li.name}${li.qty > 1 ? ` ×${li.qty}` : ""}`).join(", ")}
        </p>
      }
      <Link
        href={`/account/orders/${encodeURIComponent(order.code)}`}
        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand">
        View full details <ChevronRight size={14} />
      </Link>
    </div>);

}

function SignInCard() {
  const pathname = usePathname();
  const signedIn = useCustomer((s) => !!s.token);
  if (signedIn) {
    return <p className="text-xs text-muted">You're signed in now — ask again to see your orders.</p>;
  }
  return (
    <Button asChild size="sm" className="w-full">
      <Link href={`/account/login?next=${encodeURIComponent(pathname || "/")}`}>
        <LogIn size={16} /> Sign in to see your orders
      </Link>
    </Button>);

}

// The floating launcher that replaced the WhatsApp button.
export function ChatLauncher() {
  const { open, setOpen } = useChat();
  return (
    <button
      onClick={() => setOpen(!open)}
      aria-label={open ? "Close chat" : "Chat with our assistant"}
      aria-expanded={open}
      className="relative flex h-14 w-14 items-center justify-center rounded-full bg-brand text-white shadow-elevated transition-transform hover:scale-110">

      {!open && <span className="absolute inset-0 animate-ping rounded-full bg-brand opacity-25" />}
      {open ? <X size={24} /> : <Bot size={26} />}
    </button>);

}

// Inline "Chat with us" button for pages (product page, FAQ, contact…).
// Takes the same props as <Button>.
export function OpenChatButton({ children, onClick, ...props }) {
  const setOpen = useChat((s) => s.setOpen);
  return (
    <Button
      type="button"
      {...props}
      onClick={(e) => {
        onClick?.(e);
        setOpen(true);
      }}>
      {children ?? <><Bot size={18} /> Chat with us</>}
    </Button>);

}
