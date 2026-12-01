// The three bed constructions the store sells. `material` must match the
// value entered in a bed's Materials field in the admin — that's what the
// /products?category=beds&material=… filter matches on.
//
// Images are placeholders until the client's own bed photos are added.
export const BED_TYPES = [
{
  material: "Plywood",
  name: "Plywood Beds",
  blurb: "Strong, moisture-resistant ply frames that hold up to everyday use.",
  image: "/images/gallery/designer-bed.jpg"
},
{
  material: "Teak Wood",
  name: "Teak Wood Beds",
  blurb: "Solid teak — rich grain, heirloom strength, built to last decades.",
  image: "/images/gallery/hotel.jpg"
},
{
  material: "Engineered Wood",
  name: "Engineered Wood (MDF) Beds",
  blurb: "Smooth MDF finishes and storage designs at the best value.",
  image: "/images/gallery/dining-set.jpg"
}];

export const bedTypeHref = (t) =>
`/products?category=beds&material=${encodeURIComponent(t.material)}`;
