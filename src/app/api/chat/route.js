import Anthropic from "@anthropic-ai/sdk";
import { getFaqs, getProducts } from "@/lib/catalog";
import { getStoreConfig } from "@/lib/store-config";
import { SITE } from "@/lib/site";
import { API_BASE, toCamel } from "@/lib/api-shared";

// Storefront shopping assistant. Runs server-side so the API key never
// reaches the browser. The reply streams back as newline-delimited JSON
// events, so besides text it can put cards in the chat:
//   {type:"text", text}              part of the reply
//   {type:"products", products:[…]}  product cards with Add to Cart
//   {type:"orders", orders:[…]}      the shopper's orders
//   {type:"order", order}            one order with its tracking timeline
//   {type:"signin"}                  "sign in to see your orders" button
//   {type:"handoff"}                 a callback request reached the team
// Each finished exchange is copied to Admin → AI Chats.

export const dynamic = "force-dynamic";

const MODEL = "claude-opus-5-5";
const MAX_TURNS = 16; // most recent messages sent to the model
const MAX_CHARS = 1500; // per message
const MAX_STEPS = 4; // model calls per reply (tool round-trips)
const DECLINED = "Sorry, I can't help with that here. Tap \"Talk to a person\" and our team will help.";
const UNAVAILABLE = "Sorry, I'm having trouble right now. Please try again in a moment or call us.";
const MOBILE_RE = /^[6-9]\d{9}$/;
const SESSION_RE = /^[A-Za-z0-9_-]{8,64}$/;
const ORDER_RE = /^[A-Z0-9-]{3,40}$/;

const client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;

// ── Tools ──────────────────────────────────────────────────────────────────
// Inputs are validated by hand in runTool before anything runs.
const TOOLS = [
{
  name: "show_products",
  description:
  "Show product cards (photo, price, Add to Cart button) in the chat. Use whenever you recommend, " +
  "list or compare specific products. Pass slugs exactly as they appear in the catalog, best match first.",
  eager_input_streaming: true,
  input_schema: {
    type: "object",
    properties: {
      slugs: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 6 }
    },
    required: ["slugs"]
  }
},
{
  name: "get_my_orders",
  description:
  "List the signed-in shopper's orders with their status. Use when they ask about their orders, " +
  "a delivery, or \"where is my order\" without giving an order number.",
  eager_input_streaming: true,
  input_schema: { type: "object", properties: {} }
},
{
  name: "track_order",
  description:
  "Show the delivery tracking timeline for one of the signed-in shopper's orders. " +
  "Order numbers look like HFM-1048.",
  eager_input_streaming: true,
  input_schema: {
    type: "object",
    properties: { order_code: { type: "string" } },
    required: ["order_code"]
  }
},
{
  name: "request_callback",
  description:
  "Pass the shopper to the store team, who will phone them back. Use for cancellations, returns, " +
  "complaints, damaged items, custom sizes, bulk quotes, or whenever they ask for a person. " +
  "Only call once the shopper has given their name and 10-digit mobile number.",
  eager_input_streaming: true,
  input_schema: {
    type: "object",
    properties: {
      name: { type: "string" },
      phone: { type: "string", description: "10-digit Indian mobile number" },
      message: { type: "string", description: "What they need help with, in a sentence or two" }
    },
    required: ["name", "phone", "message"]
  }
}];


// ── Conversation from the browser ──────────────────────────────────────────
// Items are {role, content, products?, orders?}. Cards the chat showed are
// noted inside the assistant text so the model remembers what is on screen.
function cleanHistory(raw) {
  if (!Array.isArray(raw)) return null;
  const items = raw.
  filter((m) => (m?.role === "user" || m?.role === "assistant") && typeof m.content === "string").
  map((m) => ({
    role: m.role,
    content: m.content.trim().slice(0, MAX_CHARS),
    products: strings(m.products, /^[a-z0-9-]{1,120}$/),
    orders: strings(m.orders, ORDER_RE)
  })).
  filter((m) => m.content || m.products.length || m.orders.length).
  slice(-MAX_TURNS);
  while (items.length && items[0].role !== "user") items.shift();
  return items.length && items.at(-1).role === "user" ? items : null;
}

function strings(list, re) {
  return Array.isArray(list) ? list.filter((s) => typeof s === "string" && re.test(s)).slice(0, 12) : [];
}

function toModelMessages(items) {
  return items.map((m) => {
    const notes = [
    m.products.length ? `[Product cards shown: ${m.products.join(", ")}]` : "",
    m.orders.length ? `[Order cards shown: ${m.orders.join(", ")}]` : ""].
    filter(Boolean).join("\n");
    return { role: m.role, content: [m.content, notes].filter(Boolean).join("\n") || "…" };
  });
}

// ── System prompt ──────────────────────────────────────────────────────────
// Deliberately stable between requests (no timestamps, fixed ordering) so it
// is served from the prompt cache.
async function systemPrompt(products) {
  const [faqs, config] = await Promise.all([getFaqs(), getStoreConfig()]);

  const catalog = products.
  map((p) =>
  `- ${p.slug} | ${p.name} | ${p.category} | ₹${p.price}${p.mrp > p.price ? ` (MRP ₹${p.mrp})` : ""} | ` +
  `${(p.materials || []).join(", ")} | ${p.inStock === false ? "out of stock" : "in stock"}`
  ).
  join("\n");

  const faqText = faqs.map((f) => `Q: ${f.question}\nA: ${f.answer}`).join("\n\n");

  return `You are the shopping assistant on the ${SITE.name} website (${SITE.url}), a furniture store in ${SITE.address.locality}, India. You chat inside a small window on the website.

What you can do:
- Help shoppers find furniture. When you suggest specific products, always call show_products so they see cards with photo, price and an Add to Cart button — don't paste links. Up to 6 products, best match first.
- Order questions: call get_my_orders, or track_order when they give an order number. Never guess an order's status. If a tool says the shopper isn't signed in, tell them to sign in (a sign-in button appears) and stop there.
- Cancellations, returns, damage, complaints, custom sizes, bulk/office quotes, or anything you can't settle: offer a call back from the team. Ask for their name and 10-digit mobile number, then call request_callback. Never promise refunds, cancellations, discounts or delivery dates yourself.

Answer only from the catalog, FAQs and store facts below. If something isn't covered, say so and offer a call back. Never invent products, prices or policies.

Style: friendly and brief — 1 to 3 short sentences, or a few bullets. Prices in Indian rupees (₹). The cards carry the details, so don't repeat every price after showing them.

Store facts:
- Payment is online only (UPI, cards, net banking, wallets via Razorpay). There is no cash on delivery.
- Shoppers sign in to check out, and can also track orders under My Account (/account).
- Order stages: Processing → In Production → Out for Delivery → Delivered.
- Store phone: ${config.phoneDisplay || SITE.phoneDisplay}. Email: ${config.email || SITE.email}. Hours: ${SITE.hours}. Address: ${SITE.address.full}.

Catalog (slug | name | category | price | materials | stock):
${catalog}

FAQs:
${faqText}`;
}

// ── Tool execution ─────────────────────────────────────────────────────────
async function shopApi(path, { token, data } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API_BASE}${path}`, {
    method: data ? "POST" : "GET",
    headers,
    body: data ? JSON.stringify({ data }) : undefined,
    cache: "no-store",
    signal: AbortSignal.timeout(10000)
  });
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* not JSON */
  }
  return { status: res.status, ok: res.ok && json?.status !== "error", data: json?.data };
}

const card = (p) => ({
  slug: p.slug,
  name: p.name,
  price: p.price,
  mrp: p.mrp,
  image: p.images?.[0] ?? null,
  inStock: p.inStock !== false
});

const NOT_SIGNED_IN = "The shopper is not signed in, so their orders can't be looked up. A sign-in button has been shown.";

// Returns { result: text for the model, event?: card for the chat, handoff? }.
async function runTool(name, input, ctx) {
  const bad = (msg) => ({ result: `Invalid input: ${msg}. Try again with corrected input.`, isError: true });
  if (!input || typeof input !== "object" || Array.isArray(input)) return bad("expected an object");

  switch (name) {
    case "show_products":{
        if (!Array.isArray(input.slugs) || input.slugs.some((s) => typeof s !== "string")) {
          return bad("slugs must be a list of strings");
        }
        const found = [...new Set(input.slugs)].
        map((s) => ctx.bySlug.get(s.trim())).
        filter(Boolean).
        slice(0, 6);
        if (!found.length) return { result: "None of those slugs are in the catalog. Use slugs exactly as listed.", isError: true };
        return {
          result: `Shown ${found.length} product card(s): ${found.map((p) => p.name).join("; ")}.`,
          event: { type: "products", products: found.map(card) }
        };
      }

    case "get_my_orders":{
        if (!ctx.token) return { result: NOT_SIGNED_IN, event: { type: "signin" } };
        const res = await shopApi("/account/orders", { token: ctx.token });
        if (res.status === 401) return { result: NOT_SIGNED_IN, event: { type: "signin" } };
        if (!res.ok) return { result: "Couldn't load orders right now. Suggest My Account or a call back.", isError: true };
        const orders = toCamel(res.data || []).slice(0, 5);
        if (!orders.length) return { result: "The shopper has no orders yet." };
        return {
          result: orders.map((o) => `${o.code}: ${o.status}, ${o.items} item(s), ₹${o.total}, placed ${o.date}`).join("\n"),
          event: { type: "orders", orders }
        };
      }

    case "track_order":{
        const code = String(input.order_code ?? "").trim().toUpperCase().replace(/\s+/g, "");
        if (!ORDER_RE.test(code)) return bad("order_code should look like HFM-1048");
        if (!ctx.token) return { result: NOT_SIGNED_IN, event: { type: "signin" } };
        const res = await shopApi(`/account/orders/${encodeURIComponent(code)}`, { token: ctx.token });
        if (res.status === 401) return { result: NOT_SIGNED_IN, event: { type: "signin" } };
        if (res.status === 404) return { result: `No order ${code} on this shopper's account.` };
        if (!res.ok) return { result: "Couldn't load that order right now.", isError: true };
        const order = toCamel(res.data);
        const items = (order.lineItems || []).map((li) => `${li.name} ×${li.qty ?? 1}`).join(", ");
        return {
          result: `${order.code}: status ${order.status}, placed ${order.date}, total ₹${order.total}. Items: ${items || "—"}.`,
          event: { type: "order", order }
        };
      }

    case "request_callback":{
        const nameVal = String(input.name ?? "").trim().slice(0, 120);
        const phone = String(input.phone ?? "").replace(/\D/g, "").replace(/^(91|0)(?=\d{10}$)/, "");
        const message = String(input.message ?? "").trim().slice(0, 1000);
        if (!nameVal) return bad("name is required");
        if (!MOBILE_RE.test(phone)) {
          return { result: "That mobile number isn't valid — ask the shopper for a 10-digit Indian mobile number." };
        }
        const res = await shopApi("/public/leads", {
          data: { name: nameVal, phone, message: message || "Asked for a call back in the website chat.", product: "AI chat — call back" }
        });
        if (!res.ok) return { result: "Couldn't send the request. Give the shopper the store phone number instead.", isError: true };
        return {
          result: "Call-back request sent to the store team.",
          event: { type: "handoff" },
          handoff: true
        };
      }

    default:
      return { result: `Unknown tool ${name}.`, isError: true };
  }
}

// ── Transcript for Admin → AI Chats ────────────────────────────────────────
async function saveTranscript({ sessionId, token, items, reply, handoff }) {
  const key = process.env.CHAT_LOG_KEY;
  if (!key || !sessionId) return;
  const messages = [...items, reply].map((m) => ({
    role: m.role,
    content: m.content,
    products: m.products,
    orders: m.orders
  }));
  try {
    await fetch(`${API_BASE}/chat-log`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Chat-Key": key },
      body: JSON.stringify({ data: { session_id: sessionId, customer_token: token, handoff, messages } }),
      signal: AbortSignal.timeout(8000)
    });
  } catch (err) {
    console.error("[chat] transcript not saved:", err?.message ?? err);
  }
}

// ── Handler ────────────────────────────────────────────────────────────────
export async function POST(req) {
  if (!client) {
    return Response.json({ error: "Chat is not configured." }, { status: 503 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request." }, { status: 400 });
  }
  const items = cleanHistory(body?.messages);
  if (!items) return Response.json({ error: "Invalid request." }, { status: 400 });
  const sessionId = typeof body.sessionId === "string" && SESSION_RE.test(body.sessionId) ? body.sessionId : null;
  const token = typeof body.customerToken === "string" && body.customerToken.length < 2000 ? body.customerToken : null;

  const products = (await getProducts()).
  filter((p) => p.price > 0).
  sort((a, b) => a.slug.localeCompare(b.slug));
  const ctx = { token, bySlug: new Map(products.map((p) => [p.slug, p])) };
  const system = [{ type: "text", text: await systemPrompt(products), cache_control: { type: "ephemeral" } }];

  const encoder = new TextEncoder();
  const readable = new ReadableStream({
    async start(controller) {
      const emit = (event) => controller.enqueue(encoder.encode(JSON.stringify(event) + "\n"));
      const reply = { role: "assistant", content: "", products: [], orders: [] };
      let handoff = false;
      const messages = toModelMessages(items);

      try {
        for (let step = 0; step < MAX_STEPS; step++) {
          const stream = client.beta.messages.stream({
            model: MODEL,
            max_tokens: 1024,
            output_config: { effort: "low" },
            // A false-positive safety decline is retried on Anthropic's
            // recommended fallback model instead of leaving no answer.
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
            system,
            tools: TOOLS,
            messages
          });

          for await (const event of stream) {
            if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
              reply.content += event.delta.text;
              emit({ type: "text", text: event.delta.text });
            }
          }
          const message = await stream.finalMessage();

          const calls = message.content.filter((b) => b.type === "tool_use");
          // Never run tools from a turn that was refused or cut off.
          if (!calls.length || message.stop_reason !== "tool_use") break;

          messages.push({ role: "assistant", content: message.content });
          const results = [];
          for (const call of calls) {
            const out = await runTool(call.name, call.input, ctx);
            if (out.event) {
              emit(out.event);
              if (out.event.type === "products") reply.products.push(...out.event.products.map((p) => p.slug));
              if (out.event.type === "orders") reply.orders.push(...out.event.orders.map((o) => o.code));
              if (out.event.type === "order") reply.orders.push(out.event.order.code);
            }
            if (out.handoff) handoff = true;
            results.push({ type: "tool_result", tool_use_id: call.id, content: out.result, is_error: out.isError || undefined });
          }
          messages.push({ role: "user", content: results });
          // In the saved transcript, keep text from before and after the
          // cards apart (the chat window shows them as separate bubbles).
          if (reply.content && !reply.content.endsWith("\n")) reply.content += "\n\n";
        }
        if (!reply.content.trim() && !reply.products.length && !reply.orders.length && !handoff) {
          reply.content = DECLINED;
          emit({ type: "text", text: DECLINED });
        }
      } catch (err) {
        console.error("[chat]", err instanceof Anthropic.APIError ? `${err.status} ${err.message}` : err);
        if (!reply.content.trim()) {
          reply.content = UNAVAILABLE;
          emit({ type: "text", text: UNAVAILABLE });
        }
      }

      controller.close();
      reply.content = reply.content.trim();
      await saveTranscript({ sessionId, token, items, reply, handoff });
    }
  });

  return new Response(readable, {
    headers: { "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store" }
  });
}
