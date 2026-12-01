import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { img, POOL } from "@/data/images";
import { Container } from "@/components/layout/container";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";

export function FinalCta() {
  return (
    <section className="py-10 sm:py-14">
      <Container>
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-charcoal px-5 py-10 text-center sm:px-12 sm:py-14">
            <Image
              src={img(POOL.hero[2], 1600)}
              alt=""
              fill
              sizes="100vw"
              className="object-cover opacity-25" />
            
            <div className="absolute inset-0 bg-gradient-to-r from-charcoal via-charcoal/80 to-charcoal/40" />
            <div className="relative mx-auto max-w-2xl">
              <p className="eyebrow mb-3 text-bronze">Let's Begin</p>
              <h2 className="text-balance font-display text-2xl font-bold leading-tight text-white sm:text-4xl">
                Transform Your Space With Himalayan Furniture Mart
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-pretty text-white/75 sm:text-lg">
                Beds, combo sets and office chairs — order online, pay securely
                and track your delivery to your door.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button asChild size="lg">
                  <Link href="/products">
                    Shop Now <ArrowRight size={18} />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="light">
                  <Link href="/contact">Contact Us</Link>
                </Button>
              </div>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>);

}
