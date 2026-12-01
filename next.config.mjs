/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: {
    formats: ["image/avif", "image/webp"],
    // Allow images from any host so admins can paste product/gallery image URLs
    // from any source (device uploads use data: URLs and bypass this entirely).
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "**" },
    ],
  },
  experimental: {
    optimizePackageImports: ["lucide-react", "framer-motion"],
  },
  async redirects() {
    // Legacy URLs from the previous (Zyro) site → matching new pages,
    // so existing Google links and bookmarks don't 404.
    const legacyProducts = [
      "sunglasses-iubjnq",
      "hand-soap-giguos",
      "wooden-chair-mopukh",
      "classic-cap-hpeszv",
      "wool-sweater-lortoo",
      "set-of-plates-cxlzwx",
      "handmade-vase-slowpy",
      "face-serum-gxrcld",
    ];
    return [
      // Old placeholder product pages → product catalogue
      ...legacyProducts.map((slug) => ({
        source: `/${slug}`,
        destination: "/products",
        permanent: true,
      })),
      // The Analytics page was removed — its figures now live on the admin
      // dashboard. Not permanent: it's an internal console URL, so don't let
      // browsers cache the redirect forever.
      { source: "/admin/analytics", destination: "/admin", permanent: false },
      // Friendly aliases / common entry points
      { source: "/home", destination: "/", permanent: true },
      { source: "/shop", destination: "/products", permanent: true },
      { source: "/products-list", destination: "/products", permanent: true },
      { source: "/faqs", destination: "/faq", permanent: true },
      { source: "/contact-us", destination: "/contact", permanent: true },
      { source: "/login", destination: "/account/login", permanent: true },
      { source: "/track-order", destination: "/account", permanent: true },
      // Content pages removed when the site became a simple online store —
      // send old links and search results to the shop instead of a 404.
      ...["/blog", "/stories", "/case-studies", "/gallery", "/collections", "/testimonials"].flatMap((base) => [
        { source: base, destination: "/products", permanent: true },
        { source: `${base}/:slug*`, destination: "/products", permanent: true },
      ]),
      { source: "/about", destination: "/contact", permanent: true },
      { source: "/about-us", destination: "/contact", permanent: true },
    ];
  },
};

export default nextConfig;
