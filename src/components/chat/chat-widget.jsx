"use client";

import * as React from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Bot, Send, X, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useChat } from "@/store/chat";
import { cn } from "@/lib/utils";

const GREETING = {
  role: "assistant",
  content: "Hi! I'm the Himalayan Furniture Mart assistant. Ask me about beds, sofas, office chairs, combo sets, delivery or payment."
};
const SUGGESTIONS = ["Show me queen beds", "What's in the 2BHK combo?", "Do you deliver to my city?"];

// Product links in a reply (/products/slug) become real links.
function Rich({ text }) {
  return text.split(/(\/products\/[a-z0-9-]+)/g).map((part, i) =>
  part.startsWith("/products/") ?
  <Link key={i} href={part} className="font-medium text-brand underline underline-offset-2">
        view product
      </Link> :
  part
  );
}

export function ChatPanel() {
  const { open, setOpen } = useChat();
  const [messages, setMessages] = React.useState([GREETING]);
  const [input, setInput] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const listRef = React.useRef(null);

  React.useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open]);

  async function send(text) {
    const content = text.trim();
    if (!content || busy) return;
    const history = [...messages, { role: "user", content }];
    setMessages([...history, { role: "assistant", content: "" }]);
    setInput("");
    setBusy(true);

    const append = (chunk) =>
    setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: m.at(-1).content + chunk }]);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // The greeting is UI only; the model sees the shopper's turns.
        body: JSON.stringify({ messages: history.slice(1) })
      });
      if (!res.ok || !res.body) throw new Error();
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        append(decoder.decode(value, { stream: true }));
      }
    } catch {
      append("Sorry, chat is unavailable right now. Please call us or use the Contact page.");
    } finally {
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
        className="fixed inset-x-3 bottom-24 z-50 flex max-h-[70svh] flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-elevated sm:inset-x-auto sm:right-6 sm:w-96">

          <header className="flex items-center gap-3 bg-charcoal px-4 py-3 text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand">
              <Bot size={18} />
            </span>
            <span className="flex-1">
              <span className="block text-sm font-semibold">Shopping Assistant</span>
              <span className="block text-xs text-white/70">AI · replies instantly</span>
            </span>
            <button onClick={() => setOpen(false)} aria-label="Close chat" className="rounded-full p-1.5 hover:bg-white/10">
              <X size={18} />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto bg-ivory px-4 py-4" aria-live="polite">
            {messages.map((m, i) =>
          <div
            key={i}
            className={cn(
              "max-w-[85%] whitespace-pre-wrap rounded-2xl px-3.5 py-2 text-sm leading-relaxed",
              m.role === "user" ? "ml-auto bg-brand text-white" : "bg-surface text-charcoal shadow-sm"
            )}>

                {m.content ? <Rich text={m.content} /> : <Loader2 className="animate-spin text-muted" size={16} />}
              </div>
          )}
            {messages.length === 1 &&
          <div className="flex flex-wrap gap-2 pt-1">
                {SUGGESTIONS.map((s) =>
            <button
              key={s}
              onClick={() => send(s)}
              className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs text-warmbrown hover:border-brand hover:text-brand">

                    {s}
                  </button>
            )}
              </div>
          }
          </div>

          <form
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
          className="flex items-center gap-2 border-t border-border p-3">

            <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={1000}
            placeholder="Ask about products, delivery…"
            aria-label="Your message"
            className="flex-1 rounded-full border border-border bg-ivory px-4 py-2 text-sm outline-none focus:border-brand" />

            <button
            type="submit"
            disabled={busy || !input.trim()}
            aria-label="Send"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-brand text-white disabled:opacity-40">

              <Send size={16} />
            </button>
          </form>
        </motion.section>
      }
    </AnimatePresence>);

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
