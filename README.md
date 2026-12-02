# Himalayan Furniture — Website

The online store and the admin panel for Himalayan Furniture, built with
[Next.js](https://nextjs.org) (React), Tailwind CSS for styling, and Zustand
for in-browser state such as the cart.

All data (products, orders, users) comes from the separate **hf-api** repo.

## Folder guide

```
src/
  app/               Pages. Each folder is a web address:
                       app/page.jsx          → /            (home page)
                       app/products/         → /products    (shop + product pages)
                       app/cart, checkout/   → cart and payment
                       app/account/          → shopper login, register, orders
                       app/wishlist, compare, contact, faq
                       app/admin/            → /admin       (staff admin panel)
                     layout.jsx = the frame around every page (header, footer)

  components/        Building blocks used by the pages, grouped by area:
                       home/, product/, layout/ (header, footer),
                       admin/, account/, ui/ (buttons, inputs, dialogs) …

  lib/               Shared code with no screen of its own:
                       api.js        talks to the API (admin side)
                       shop-api.js   talks to the API (shopper side)
                       catalog.js    product helpers
                       seo.js        page titles / share previews
                       site.js       shop name, contact details

  store/             Things the browser remembers between pages:
                       cart.js, wishlist.js, customer.js (signed-in shopper),
                       admin-auth.js (signed-in staff), toast.js (pop-up messages)

  data/              Content kept in code:
                       always used:   hero-slides, why, images
                       backup only:   products, categories, FAQs, testimonials,
                                      locations — the live versions come from
                                      the API; these show if it can't be reached

public/              Images, logos and icons, served as-is

scripts/             One-off tools: export-*.mjs copy the content in src/data
                     into the API's scripts/data/ folder for importing
```

## Running it locally

1. Install Node.js 20+ and run `npm install`.
2. Create `.env.local` (never commit it):

   ```
   NEXT_PUBLIC_API_URL=http://localhost:9292/api
   ```

   For the live API use `https://<your-api-host>/api` — keep the `/api` ending.
3. `npm run dev` → open http://localhost:3000 (admin panel at `/admin`).

`npm run build` checks that the whole site compiles before you push.
