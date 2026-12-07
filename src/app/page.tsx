"use client";

import { motion, useScroll, useSpring } from "framer-motion";
import CinematicHero from "@/components/landing/CinematicHero";
import FeaturesSection from "@/components/landing/FeaturesSection";
import HowItWorksSection from "@/components/landing/HowItWorksSection";
import TripPreviewSection from "@/components/landing/TripPreviewSection";
import PricingSection from "@/components/landing/PricingSection";
import FAQSection from "@/components/landing/FAQSection";
import CTASection from "@/components/landing/CTASection";

const WAYPOINTS = [
  { id: "features", label: "Features" },
  { id: "how-it-works", label: "Route" },
  { id: "trip-preview", label: "Preview" },
  { id: "pricing", label: "Plans" },
  { id: "faq", label: "FAQ" },
];

export default function Home() {
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  });

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      {/* Floating Journey Route Progress Rail */}
      <nav
        aria-label="Page section progress"
        className="fixed right-5 top-1/2 -translate-y-1/2 z-40 hidden xl:flex flex-col items-center gap-3 rounded-full border border-brand-ink/10 bg-white/80 px-2 py-3.5 shadow-neu-sm backdrop-blur-md"
      >
        <div className="relative h-24 w-1 rounded-full bg-brand-bg-mid overflow-hidden">
          <motion.div
            style={{ scaleY: smoothProgress, originY: 0 }}
            className="h-full w-full rounded-full bg-brand-orange"
          />
        </div>

        <div className="flex flex-col items-center gap-2">
          {WAYPOINTS.map((wp) => (
            <button
              key={wp.id}
              type="button"
              onClick={() => scrollToSection(wp.id)}
              className="group relative flex h-3 w-3 items-center justify-center"
              aria-label={`Jump to ${wp.label}`}
            >
              <span className="h-2 w-2 rounded-full bg-brand-ink/30 transition-all duration-200 group-hover:scale-125 group-hover:bg-brand-orange" />
              <span className="pointer-events-none absolute right-6 whitespace-nowrap rounded-full bg-brand-ink px-2.5 py-0.5 text-[10px] font-semibold text-white opacity-0 translate-x-1 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0">
                {wp.label}
              </span>
            </button>
          ))}
        </div>
      </nav>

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
