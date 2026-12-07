"use client";

import CinematicHero from "@/components/landing/CinematicHero";
import FeaturesSection from "@/components/landing/FeaturesSection";
import HowItWorksSection from "@/components/landing/HowItWorksSection";
import TripPreviewSection from "@/components/landing/TripPreviewSection";
import PricingSection from "@/components/landing/PricingSection";
import FAQSection from "@/components/landing/FAQSection";
import CTASection from "@/components/landing/CTASection";

export default function Home() {
  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      <CinematicHero />
      <FeaturesSection />
      <HowItWorksSection />
      <TripPreviewSection />
      <PricingSection />
      <FAQSection />
      <CTASection />
    </div>
  );
}
