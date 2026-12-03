"use client";

import CinematicHero from "@/components/landing/CinematicHero";
import FeaturedPlacesSection from "@/components/landing/FeaturedPlacesSection";
import PricingSection from "@/components/landing/PricingSection";
import FAQSection from "@/components/landing/FAQSection";
import CTASection from "@/components/landing/CTASection";

export default function Home() {
  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      <CinematicHero />
      <FeaturedPlacesSection />
      <PricingSection />
      <FAQSection />
      <CTASection />
    </div>
  );
}
