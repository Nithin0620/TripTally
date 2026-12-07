"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { MapPin, Plane, Compass } from "lucide-react";

const ICONS = [MapPin, Plane, Compass];

export default function PageTransitionLoader({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isNavigating, setIsNavigating] = useState(false);
  const [iconIndex, setIconIndex] = useState(0);
  const prevPath = useRef(pathname);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (pathname !== prevPath.current) {
      prevPath.current = pathname;
      if (timerRef.current) clearTimeout(timerRef.current);
      setIconIndex((i) => (i + 1) % ICONS.length);
      setIsNavigating(true);
      timerRef.current = setTimeout(() => {
        setIsNavigating(false);
      }, 550);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [pathname]);

  const Icon = ICONS[iconIndex];

  return (
    <>
      {children}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: isNavigating ? 1 : 0 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
        className={`fixed inset-0 z-[100] flex items-center justify-center ${
          isNavigating ? "bg-white pointer-events-auto" : "pointer-events-none"
        }`}
      >
        {isNavigating && (
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-col items-center gap-2 text-center"
          >
            <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-brand-bg-mid text-brand-orange">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="absolute inset-0 rounded-full border-2 border-brand-orange/30"
              />
              <motion.div
                animate={{ rotate: -540 }}
                transition={{ duration: 1.4, repeat: Infinity, ease: "linear" }}
                className="absolute inset-[3px] rounded-full border-2 border-brand-orange"
              />
              <Icon className="h-6 w-6" strokeWidth={2} />
            </div>

            <h2 className="font-serif-display font-normal text-brand-ink text-xl sm:text-2xl tracking-tight mb-0.5">
              TripTally
            </h2>
            <p className="text-xs uppercase tracking-[0.2em] text-brand-light">
              Loading your trip…
            </p>
          </motion.div>
        )}
      </motion.div>
    </>
  );
}


