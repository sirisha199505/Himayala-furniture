// Homepage photos (full-HD, 16:9 — keep new ones 2400×1350 so they stay
// sharp on large screens). Each photo is used in one place only.
//
// COMBO_SETS — the 1 BHK / 2 BHK carousel below the hero: a room photo with
//   labels pointing at each piece. A label's `x`/`y` are percentages of the
//   photo's width/height at the piece it names; if you swap the photo,
//   re-measure them. `href` is where clicking it goes.
// HERO_SLIDES — the full-screen banner: one category per slide with a
//   left-aligned headline.
//
// The room photos are placeholders until the client's own combo-set photos
// arrive — replace `image` and the labels together.
export const COMBO_SETS = [
{
  size: "2 BHK",
  sub: "Everything you need for a beautiful home",
  image: "/images/hd/combo-2bhk.jpg",
  href: "/products?category=furniture-sets",
  labels: [
  { text: "L Shape Sofa", x: 76, y: 68, href: "/products?category=sofas" },
  { text: "Centre Table", x: 55, y: 77, href: "/products?q=table" },
  { text: "Accent Chair", x: 19, y: 64, href: "/products?category=chairs" },
  { text: "Pouf", x: 31, y: 81, href: "/products?category=sofas" },
  { text: "Side Table", x: 7, y: 82, href: "/products?q=table" }]

},
{
  size: "1 BHK",
  sub: "Move-in ready, in a single order",
  image: "/images/hd/combo-1bhk.jpg",
  href: "/products?category=furniture-sets",
  labels: [
  { text: "Upholstered Bed", x: 44, y: 52, href: "/products?category=beds" },
  { text: "Bed Bench", x: 74, y: 70, href: "/products?category=beds" },
  { text: "Storage Cabinet", x: 11, y: 56, href: "/products?category=storage-furniture" },
  { text: "Storage Cabinet", x: 70, y: 34, href: "/products?category=storage-furniture" }]

}];

// Hero banners (one per category), shown above the combo carousel.
export const HERO_SLIDES = [
{
  eyebrow: "Wardrobes",
  heading: "Storage That",
  highlight: "Looks Beautiful",
  sub: "Hinged and sliding wardrobes built for everyday use, in finishes for every room.",
  image: "/images/hd/wardrobe.jpg",
  href: "/products?category=wardrobes",
  cta: "Shop Wardrobes"
},
{
  eyebrow: "Beds",
  heading: "Rest In",
  highlight: "Quiet Luxury",
  sub: "Plywood, teak and engineered-wood beds — pick the build that suits your home.",
  image: "/images/hd/bed.jpg",
  href: "/products?category=beds",
  cta: "Shop Beds"
},
{
  eyebrow: "Living Room",
  heading: "Crafted For",
  highlight: "Beautiful Living",
  sub: "Sofas and living-room furniture that turn a house into a home.",
  image: "/images/hd/sofa.jpg",
  href: "/products?category=sofas",
  cta: "Shop Sofas"
},
{
  eyebrow: "Dining",
  heading: "Gather Around",
  highlight: "Every Meal",
  sub: "Four- and six-seater dining sets for family dinners and festive feasts.",
  image: "/images/hd/dining.jpg",
  href: "/products?category=dining-sets",
  cta: "Shop Dining"
},
{
  eyebrow: "Office Furniture",
  heading: "Work In",
  highlight: "Boardroom Style",
  sub: "BIFMA-certified ergonomic chairs, desks and workstations for productive spaces.",
  image: "/images/hd/office.jpg",
  href: "/products?category=chairs",
  cta: "Shop Office Chairs"
}];
