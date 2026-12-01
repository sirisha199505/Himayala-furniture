import { getProducts } from "@/lib/catalog";
import { Container } from "@/components/layout/container";
import { BestSellerTabs } from "@/components/home/best-seller-tabs";

// Tabs shown in this order; a tab only appears if that category has
// products for sale.
const TABS = [
{ category: "wardrobes", label: "Wardrobe" },
{ category: "beds", label: "Bedroom" },
{ category: "chairs", label: "Office Chairs" },
{ category: "sofas", label: "Sofa" },
{ category: "dining-sets", label: "Dining Table" },
{ category: "storage-furniture", label: "Storage" }];

const PER_TAB = 8;

// "Our Best Seller": category tabs over a grid of product cards. Products
// flagged Best Seller in admin come first in each tab.
export async function BestSellers() {
  const products = (await getProducts()).filter((p) => p.price > 0);
  const tabs = TABS.map((t) => ({
    ...t,
    products: products.
    filter((p) => p.category === t.category).
    sort((a, b) => Number(!!b.bestSeller) - Number(!!a.bestSeller)).
    slice(0, PER_TAB)
  })).
  filter((t) => t.products.length > 0).
  slice(0, 5);
  if (tabs.length === 0) return null;

  return (
    <section className="py-10 sm:py-14">
      <Container>
        <BestSellerTabs tabs={tabs} />
      </Container>
    </section>);

}
