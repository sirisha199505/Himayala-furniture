/**
 * Global site configuration — single source of truth for brand, contact,
 * navigation and SEO defaults. Values sourced from himalayanfurnituremart.in.
 */

export const SITE = {
  name: "Himalayan Furniture Mart",
  shortName: "Himalayan Furniture",
  legalName: "Himalayan Furniture Mart",
  tagline: "Crafted For Beautiful Living",
  description:
  "Himalayan Furniture Mart designs and crafts premium furniture for beautiful living — sofas, beds, dining sets, office furniture, wardrobes and bespoke pieces. Luxury look, everyday comfort, with pan-India delivery and expert installation.",
  url: "https://himalayanfurnituremart.in",
  locale: "en_IN",
  phone: "+918977392288",
  phoneDisplay: "+91 89773 92288",
  whatsapp: "918977392288",
  email: "himalayanfurnituremart@gmail.com",
  foundingYear: 2015,
  promises: ["High Quality", "Best Price", "No Compromise"],
  address: {
    street: "H, 490/25, opp. Hotel City Diamond, Huda Colony, Asif Nagar",
    locality: "Hyderabad",
    region: "Telangana",
    postalCode: "500028",
    country: "IN",
    full: "H, 490/25, opp. Hotel City Diamond, Huda Colony, Asif Nagar, Hyderabad, Telangana 500028"
  },
  geo: { lat: 17.385, lng: 78.4867 },
  hours: "Mon–Sun: 10:00 AM – 8:00 PM",
  social: {
    instagram: "https://instagram.com/himalayanfurnituremart",
    facebook: "https://facebook.com/himalayanfurnituremart",
    youtube: "https://youtube.com/@himalayanfurnituremart",
    pinterest: "https://pinterest.com/himalayanfurnituremart"
  }
};

export function whatsappLink(message) {
  const text = encodeURIComponent(
    message ?? `Hi ${SITE.name}, I'd like to know more about your furniture.`
  );
  return `https://wa.me/${SITE.whatsapp}?text=${text}`;
}

export function telLink() {
  return `tel:${SITE.phone}`;
}

// Header menu: one item per furniture type, each with a dropdown of
// sub-types (Caspian-style). Every link is a filtered shop URL; the header
// hides any link with no products behind it (see `countFor`), so a sub-type
// appears by itself once products for it exist.
const shop = (params) => `/products?${new URLSearchParams(params)}`;

export const MAIN_NAV = [
{
  label: "Beds", href: shop({ category: "beds" }),
  children: [
  { label: "Plywood Beds", href: shop({ category: "beds", material: "Plywood" }) },
  { label: "Teak Wood Beds", href: shop({ category: "beds", material: "Teak Wood" }) },
  { label: "Engineered Wood Beds", href: shop({ category: "beds", material: "Engineered Wood" }) },
  { label: "Marriage Set Beds", href: shop({ category: "beds", q: "marriage set" }) },
  { label: "Classic Polished Beds", href: shop({ category: "beds", q: "classic polished" }) }]

},
{
  label: "Sofa", href: shop({ category: "sofas" }),
  children: [
  { label: "L Shape Sofa", href: shop({ category: "sofas", q: "l-shaped" }) },
  { label: "3 Seater Sofa", href: shop({ category: "sofas", q: "3-seater" }) },
  { label: "2 Seater Sofa", href: shop({ category: "sofas", q: "2-seater" }) },
  { label: "Lounge Seating", href: shop({ category: "office-furniture", q: "lounge" }) }]

},
{
  label: "Wardrobe", href: shop({ category: "wardrobes" }),
  children: [
  { label: "3 Door Wardrobe", href: shop({ category: "wardrobes", q: "3-door" }) },
  { label: "4 Door Wardrobe", href: shop({ category: "wardrobes", q: "4-door" }) },
  { label: "Sliding Wardrobe", href: shop({ category: "wardrobes", q: "sliding" }) }]

},
{
  label: "Dining", href: shop({ category: "dining-sets" }),
  children: [
  { label: "4 Seater Dining", href: shop({ category: "dining-sets", q: "4-seater" }) },
  { label: "6 Seater Dining", href: shop({ category: "dining-sets", q: "6-seater" }) }]

},
{
  label: "Office Chairs", href: shop({ category: "chairs" }),
  children: [
  { label: "High Back Chairs", href: shop({ category: "chairs", q: "high-back" }) },
  { label: "Mid Back Chairs", href: shop({ category: "chairs", q: "mid-back" }) },
  { label: "Visitor Chairs", href: shop({ category: "chairs", q: "visitor" }) },
  { label: "Training Chairs", href: shop({ category: "chairs", q: "training" }) },
  { label: "Café & Shell Chairs", href: shop({ category: "chairs", q: "shell" }) }]

},
{
  label: "Furniture Sets", href: shop({ category: "furniture-sets" }),
  children: [
  { label: "1 BHK Sets", href: shop({ category: "furniture-sets", q: "1bhk" }) },
  { label: "2 BHK Sets", href: shop({ category: "furniture-sets", q: "2bhk" }) }]

},
{
  label: "Storage", href: shop({ category: "storage-furniture" }),
  children: [
  { label: "TV Units", href: shop({ category: "tv-units" }) },
  { label: "Study Tables", href: shop({ category: "study-tables" }) },
  { label: "Shoe Racks", href: shop({ category: "storage-furniture", q: "shoe" }) },
  { label: "Bookshelves", href: shop({ category: "storage-furniture", q: "bookshelf" }) }]

},
{ label: "Contact", href: "/contact" }];


// How many live products a menu link leads to — the same category /
// material / keyword rules the shop page applies to that URL.
export function countFor(products, href) {
  if (!href.startsWith("/products")) return Infinity;
  const params = new URLSearchParams(href.split("?")[1] ?? "");
  const category = params.get("category");
  const material = params.get("material");
  const q = params.get("q")?.toLowerCase();
  return products.filter((p) =>
  (!category || p.category === category) && (
  !material || (p.materials ?? []).includes(material)) && (
  !q || [p.name, p.shortDescription, p.description].join(" ").toLowerCase().includes(q))
  ).length;
}
