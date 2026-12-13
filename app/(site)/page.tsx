import { Suspense } from "react";
import { About } from "@/components/about/About";
import { Hero } from "@/components/hero/Hero";
import { Footer } from "@/components/site/Footer";
import { UpNextSection } from "@/components/up-next/UpNextSection";
import { JsonLd, SITE_GRAPH } from "@/lib/JsonLd";

export default function Home() {
  return (
    <>
      <JsonLd data={SITE_GRAPH} />
      <Hero />
      <About />
      {/* The events are edited in the admin portal, so they are read on each
          visit; everything around them stays prerendered. */}
      <Suspense fallback={null}>
        <UpNextSection />
      </Suspense>
      <Footer />
    </>
  );
}
