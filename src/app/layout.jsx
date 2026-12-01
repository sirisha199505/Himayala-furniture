
import { Playfair_Display, Inter, Cormorant_Garamond } from "next/font/google";
import "./globals.css";
import { SITE } from "@/lib/site";
import { getStoreConfig } from "@/lib/store-config";
import { JsonLd } from "@/components/seo/json-ld";
import { localBusinessLd, DEFAULT_OG } from "@/lib/seo";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { FloatingActions } from "@/components/layout/floating-actions";
import { ScrollToTop } from "@/components/layout/scroll-to-top";
import { CompareBar } from "@/components/layout/compare-bar";
import { Toaster } from "@/components/ui/toaster";
import { CatalogProvider } from "@/components/providers/catalog-provider";

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
  weight: ["400", "500", "600", "700", "800"]
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap"
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin"],
  variable: "--font-cormorant",
  display: "swap",
  weight: ["400", "500", "600", "700"]
});

export async function generateMetadata() {
  const config = await getStoreConfig();
  const titleDefault = `${config.name} — ${config.tagline}`;
  return {
    metadataBase: new URL(SITE.url),
    title: {
      default: titleDefault,
      template: `%s | ${config.name}`
    },
    description: config.description,
    applicationName: config.name,
    keywords: [
    "premium furniture",
    "luxury furniture India",
    "custom furniture",
    "sofas",
    "beds",
    "dining sets",
    "office furniture",
    "wardrobes",
    "Himalayan Furniture Mart"],

    authors: [{ name: config.name }],
    creator: config.name,
    publisher: config.name,
    formatDetection: { telephone: true, address: true },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large" }
    },
    alternates: { canonical: SITE.url },
    openGraph: {
      type: "website",
      locale: SITE.locale,
      url: SITE.url,
      siteName: config.name,
      title: titleDefault,
      description: config.description,
      images: [{ url: DEFAULT_OG, width: 1200, height: 630, alt: config.name }]
    },
    twitter: {
      card: "summary_large_image",
      title: titleDefault,
      description: config.description,
      images: [DEFAULT_OG]
    }
  };
}

export const viewport = {
  themeColor: "#c54a11",
  width: "device-width",
  initialScale: 1
};

export default async function RootLayout({
  children
}) {
  const config = await getStoreConfig();
  return (
    <html
      lang="en"
      className={`${playfair.variable} ${inter.variable} ${cormorant.variable}`}>
      
      <body className="min-h-screen bg-background antialiased">
        <JsonLd data={localBusinessLd()} />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded-full focus:bg-brand focus:px-5 focus:py-2 focus:text-white">
          
          Skip to content
        </a>
        <ScrollToTop />
        <CatalogProvider>
          <Header config={config} />
          <main id="main">{children}</main>
          <Footer config={config} />
          <FloatingActions />
          <CompareBar />
          <Toaster />
        </CatalogProvider>
      </body>
    </html>);

}
