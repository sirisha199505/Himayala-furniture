import { getProducts, bestSellersOf } from "@/lib/catalog";
import { Container } from "@/components/layout/container";
import { BestSellersCarousel } from "@/components/home/best-sellers-carousel";

export async function BestSellers() {
  const products = await getProducts();
  const featured = bestSellersOf(products);
  return (
    <section className="bg-beige/60 py-10 sm:py-14">
      <Container>
        <BestSellersCarousel products={featured} />
      </Container>
    </section>);

}
