"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Award,
  Check,
  ChevronRight,
  Compass,
  Heart,
  MapPin,
  Minus,
  Plus,
  Sparkles,
  Star,
  Tv,
  Utensils,
  Wifi,
  Wine,
} from "lucide-react";
import {
  FEATURED_PLACES,
  FeaturedPlace,
  INTERIOR_THUMBS,
  SAMPLE_AVATARS,
} from "./data";

interface FlightState {
  place: FeaturedPlace;
  fromRect: { top: number; left: number; width: number; height: number };
  landed: boolean;
  targetRect: { top: number; left: number; width: number; height: number } | null;
}

const AMENITIES = [
  { icon: Wifi, label: "Fast Wi-Fi" },
  { icon: Wine, label: "Personal Bar" },
  { icon: Compass, label: "River Pier Access" },
  { icon: Award, label: "Verified Host" },
  { icon: Tv, label: "Private Cinema" },
  { icon: Utensils, label: "Room Service" },
];

export default function FeaturedPlacesSection() {
  const router = useRouter();
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [poppedId, setPoppedId] = useState<string | null>(null);
  const [selectedPlace, setSelectedPlace] = useState<FeaturedPlace | null>(null);
  const [flight, setFlight] = useState<FlightState | null>(null);
  const [detailGuests, setDetailGuests] = useState(2);
  const [booked, setBooked] = useState(false);

  const detailMainImgRef = useRef<HTMLDivElement>(null);

  const toggleLike = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setLikedIds((prev) => ({ ...prev, [id]: !prev[id] }));
    setPoppedId(id);
    setTimeout(() => setPoppedId((curr) => (curr === id ? null : curr)), 280);
  };

  const openDetail = (place: FeaturedPlace, cardEl: HTMLElement | null) => {
    setBooked(false);
    setDetailGuests(2);
    if (!cardEl) {
      setSelectedPlace(place);
      return;
    }

    const rect = cardEl.getBoundingClientRect();
    setSelectedPlace(place);
    setFlight({
      place,
      fromRect: {
        top: rect.top,
        left: rect.left,
        width: rect.width,
        height: rect.height,
      },
      landed: false,
      targetRect: null,
    });
  };

  // Measure target main image rect after detail view mounts, then animate flight
  useEffect(() => {
    if (!flight || flight.targetRect) return;
    const raf = requestAnimationFrame(() => {
      const targetEl = detailMainImgRef.current;
      if (!targetEl) {
        setFlight((prev) => (prev ? { ...prev, landed: true } : null));
        return;
      }
      const r = targetEl.getBoundingClientRect();
      setFlight((prev) =>
        prev
          ? {
              ...prev,
              targetRect: {
                top: r.top,
                left: r.left,
                width: r.width,
                height: r.height,
              },
            }
          : null
      );
    });
    return () => cancelAnimationFrame(raf);
  }, [flight]);

  // Swap in real detail photo after 900ms flight
  useEffect(() => {
    if (!flight?.targetRect || flight.landed) return;
    const timer = setTimeout(() => {
      setFlight((prev) => (prev ? { ...prev, landed: true } : null));
    }, 900);
    return () => clearTimeout(timer);
  }, [flight]);

  // Lock body scroll when detail overlay is open
  useEffect(() => {
    if (!selectedPlace) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSelectedPlace(null);
        setFlight(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [selectedPlace]);

  const closeDetail = () => {
    setSelectedPlace(null);
    setFlight(null);
  };

  const similarPlaces = selectedPlace
    ? FEATURED_PLACES.filter((p) => p.id !== selectedPlace.id).slice(0, 4)
    : [];

  return (
    <section
      id="featured-stays"
      className="relative z-[12] -mt-[8vh] sm:-mt-[17vh] pb-16 px-[clamp(20px,9.5vw,170px)]"
    >
      {/* Header */}
      <div className="mb-7 flex items-center justify-between gap-4">
        <h2
          className="font-serif-display font-normal text-brand-ink"
          style={{ fontSize: "clamp(26px, 2.45vw, 36px)" }}
        >
          Curated Places to Stay
        </h2>

        <Link
          href="/explore"
          className="rounded-[20px] border-[1.4px] border-brand-ink px-5 py-2 text-xs sm:text-sm font-medium text-brand-ink transition-colors duration-200 hover:bg-brand-ink hover:text-white"
        >
          See All
        </Link>
      </div>

      {/* 2 x 4 Photo Cards Grid */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4"
        style={{ gap: "clamp(14px, 2.2vw, 30px)" }}
      >
        {FEATURED_PLACES.map((place, idx) => {
          const isLiked = Boolean(likedIds[place.id]);
          const isPopped = poppedId === place.id;

          return (
            <motion.article
              key={place.id}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{
                duration: 0.65,
                delay: (idx % 4) * 0.09,
                ease: [0.16, 1, 0.3, 1],
              }}
              onClick={(e) => openDetail(place, e.currentTarget)}
              className="group relative aspect-[203/268] cursor-pointer overflow-hidden rounded-[12px] shadow-card transition-all duration-500 hover:-translate-y-1.5 hover:shadow-card-hover"
            >
              <img
                src={place.photo700}
                alt={place.name}
                className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.07]"
              />

              {/* Bottom darkening gradient */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"
              />

              {/* Top-left frosted price pill */}
              <div className="absolute left-3 top-3 rounded-[6px] bg-white/82 px-2.5 py-1 text-[11.5px] font-semibold text-brand-ink backdrop-blur-[6px]">
                ${place.price.toLocaleString()}
                <span className="font-normal text-brand-ink/60">/night</span>
              </div>

              {/* Top-right heart button */}
              <button
                type="button"
                onClick={(e) => toggleLike(e, place.id)}
                aria-label={isLiked ? `Remove ${place.name} from favorites` : `Save ${place.name}`}
                className="absolute right-3 top-3 flex h-[30px] w-[30px] items-center justify-center rounded-full bg-white text-brand-ink shadow-sm transition-transform"
                style={{
                  transform: isPopped ? "scale(1.35)" : "scale(1)",
                }}
              >
                <Heart
                  className={`h-3.5 w-3.5 transition-colors ${
                    isLiked ? "fill-brand-heart text-brand-heart" : "text-brand-ink"
                  }`}
                />
              </button>

              {/* Bottom-left info */}
              <div className="absolute inset-x-3.5 bottom-3.5 text-white">
                <h3 className="text-[15.5px] font-semibold leading-snug">{place.name}</h3>
                <p className="mt-0.5 flex items-center gap-1 text-[11.5px] text-white/85">
                  <MapPin className="h-3 w-3 shrink-0" />
                  <span className="truncate">{place.area}</span>
                </p>
                <div className="mt-1.5 flex items-center gap-1.5">
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: 5 }).map((_, sIdx) => (
                      <Star
                        key={sIdx}
                        className="h-3 w-3 fill-brand-star text-brand-star"
                      />
                    ))}
                  </div>
                  <span className="text-[11px] font-medium text-white/90">
                    {place.rating.replace(".", ",")}
                  </span>
                </div>
              </div>
            </motion.article>
          );
        })}
      </div>

      {/* Shared-element Detail Overlay */}
      {selectedPlace && (
        <div
          className="fixed inset-0 z-[70] overflow-y-auto bg-white animate-[fadeIn_0.55s_ease]"
          role="dialog"
          aria-modal="true"
          aria-label={selectedPlace.name}
        >
          {/* Top 290px peach band */}
          <div className="relative bg-gradient-to-b from-[#f7d9c6] via-[#f7d9c6] to-white pt-[74px]">
            <div className="mx-auto max-w-6xl px-[clamp(20px,5vw,48px)] pt-6 pb-8">
              {/* Breadcrumb */}
              <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-[12.5px] text-brand-ink">
                <button
                  type="button"
                  onClick={closeDetail}
                  className="font-medium hover:underline"
                >
                  Home
                </button>
                <ChevronRight className="h-3.5 w-3.5 text-brand-muted" />
                <Link href="/explore" onClick={closeDetail} className="hover:underline">
                  Places to stay
                </Link>
                <ChevronRight className="h-3.5 w-3.5 text-brand-muted" />
                <span className="text-brand-muted">
                  {selectedPlace.name}, {selectedPlace.area}
                </span>
              </nav>

              {/* Two columns: 1.18fr / 1fr */}
              <div className="grid grid-cols-1 lg:grid-cols-[1.18fr_1fr] gap-10 items-start">
                {/* Left column: Main photo + 3 interior thumbnails */}
                <div>
                  <div
                    ref={detailMainImgRef}
                    className="relative aspect-[512/445] w-full overflow-hidden rounded-[10px] bg-brand-bg-mid"
                  >
                    <img
                      src={selectedPlace.photo1400}
                      alt={selectedPlace.name}
                      className={`h-full w-full object-cover transition-opacity duration-300 ${
                        !flight || flight.landed ? "opacity-100" : "opacity-0"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={(e) => toggleLike(e, selectedPlace.id)}
                      aria-label="Favorite place"
                      className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-md"
                    >
                      <Heart
                        className={`h-4 w-4 ${
                          likedIds[selectedPlace.id]
                            ? "fill-brand-heart text-brand-heart"
                            : "text-brand-ink"
                        }`}
                      />
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-4">
                    {INTERIOR_THUMBS.map((thumb, idx) => (
                      <div
                        key={thumb}
                        className="relative aspect-square overflow-hidden rounded-[10px] transition-transform duration-300 hover:-translate-y-1"
                      >
                        <img
                          src={thumb}
                          alt={`${selectedPlace.name} interior ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                        {idx === 2 && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-lg font-semibold text-white">
                            +9
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Right column: Details + Booking / Add to Trip card */}
                <motion.div
                  initial={{ opacity: 0, y: 26 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
                  className="space-y-6"
                >
                  <div>
                    <h1 className="font-serif-display text-3xl sm:text-[38px] font-normal leading-tight text-brand-ink">
                      {selectedPlace.name}
                    </h1>
                    <div className="mt-2.5 flex items-center gap-2 text-sm text-brand-muted">
                      <span>Hosted by</span>
                      <img
                        src={SAMPLE_AVATARS[0]}
                        alt={selectedPlace.hostName}
                        className="h-5 w-5 rounded-full object-cover"
                      />
                      <span className="font-medium text-brand-ink">{selectedPlace.hostName}</span>
                    </div>
                  </div>

                  <div>
                    <h2 className="font-serif-display text-xl font-normal text-brand-ink">
                      About {selectedPlace.name}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-brand-muted">
                      {selectedPlace.description}
                    </p>
                  </div>

                  {/* Booking / Trip Action Card */}
                  <div className="rounded-[18px] bg-white p-5 shadow-warm-bar border border-brand-ink/8">
                    <div className="flex items-baseline gap-1">
                      <span className="text-[26px] font-semibold text-brand-ink">
                        ${selectedPlace.price.toLocaleString()}
                      </span>
                      <span className="text-sm text-brand-muted">/night</span>
                    </div>

                    <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-[#f5f3f4] p-3 text-xs">
                      <div>
                        <p className="font-semibold uppercase tracking-wider text-brand-light">
                          Check In
                        </p>
                        <p className="mt-0.5 font-medium text-brand-ink">Dec 22, 2026</p>
                      </div>
                      <div className="border-l border-brand-ink/10 pl-3">
                        <p className="font-semibold uppercase tracking-wider text-brand-light">
                          Check Out
                        </p>
                        <p className="mt-0.5 font-medium text-brand-ink">Dec 27, 2026</p>
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between py-1">
                      <span className="text-sm font-medium text-brand-ink">Guests</span>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setDetailGuests((g) => Math.max(1, g - 1))}
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-brand-ink/20 text-brand-ink"
                          aria-label="Decrease guests"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-4 text-center text-sm font-semibold">
                          {detailGuests}
                        </span>
                        <button
                          type="button"
                          onClick={() => setDetailGuests((g) => Math.min(16, g + 1))}
                          className="flex h-7 w-7 items-center justify-center rounded-full border border-brand-ink/20 text-brand-ink"
                          aria-label="Increase guests"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-col sm:flex-row gap-2.5">
                      <button
                        type="button"
                        onClick={() => setBooked(true)}
                        className={`flex-1 rounded-full py-3 text-sm font-semibold text-white transition-colors ${
                          booked
                            ? "bg-emerald-600"
                            : "bg-brand-orange hover:bg-brand-accent-hover"
                        }`}
                      >
                        {booked ? (
                          <span className="inline-flex items-center gap-1.5">
                            <Check className="h-4 w-4" />
                            Added to Trip
                          </span>
                        ) : (
                          "Reserve for Trip"
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          closeDetail();
                          router.push(
                            `/ai-planner?destination=${encodeURIComponent(selectedPlace.area)}&adults=${detailGuests}`
                          );
                        }}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full border border-brand-ink/20 px-5 py-3 text-sm font-semibold text-brand-ink hover:bg-brand-bg-soft transition-colors"
                      >
                        <Sparkles className="h-4 w-4 text-brand-orange" />
                        AI Itinerary
                      </button>
                    </div>
                  </div>

                  {/* Rating row */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-y border-brand-ink/10 py-4">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-xl font-bold text-brand-ink">
                          {selectedPlace.rating}
                        </span>
                        <span className="text-xs text-brand-muted">
                          ({selectedPlace.reviews} reviews)
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className="h-3.5 w-3.5 fill-brand-heart text-brand-heart"
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex -space-x-2.5">
                      {SAMPLE_AVATARS.map((av, i) => (
                        <img
                          key={av}
                          src={av}
                          alt={`Reviewer ${i + 1}`}
                          className="h-[38px] w-[38px] rounded-full border-2 border-white object-cover"
                        />
                      ))}
                    </div>

                    <Link
                      href="/explore"
                      onClick={closeDetail}
                      className="rounded-full border border-brand-ink/25 px-4 py-1.5 text-xs font-semibold text-brand-ink hover:bg-brand-ink hover:text-white transition-colors"
                    >
                      Explore More
                    </Link>
                  </div>

                  {/* Amenities 3x2 grid */}
                  <div>
                    <h3 className="font-serif-display text-lg font-normal text-brand-ink mb-3">
                      Amenities
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                      {AMENITIES.map((am) => {
                        const Icon = am.icon;
                        return (
                          <div
                            key={am.label}
                            className="flex items-center gap-2.5 text-xs font-medium text-brand-muted"
                          >
                            <Icon className="h-4 w-4 text-brand-ink" strokeWidth={1.6} />
                            <span>{am.label}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              </div>

              {/* Similar Places */}
              <div className="mt-14 pb-12">
                <h2 className="font-serif-display text-2xl sm:text-3xl font-normal text-brand-ink mb-6">
                  Similar Places to Stay
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                  {similarPlaces.map((sim) => (
                    <article
                      key={sim.id}
                      onClick={(e) => openDetail(sim, e.currentTarget)}
                      className="group relative aspect-[203/268] cursor-pointer overflow-hidden rounded-[12px] shadow-card transition-all duration-300 hover:-translate-y-1"
                    >
                      <img
                        src={sim.photo700}
                        alt={sim.name}
                        className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                      <div className="absolute left-3 top-3 rounded-[6px] bg-white/82 px-2.5 py-1 text-[11.5px] font-semibold text-brand-ink backdrop-blur-[6px]">
                        ${sim.price.toLocaleString()}
                        <span className="font-normal text-brand-ink/60">/night</span>
                      </div>
                      <div className="absolute inset-x-3.5 bottom-3.5 text-white">
                        <h3 className="text-[15px] font-semibold">{sim.name}</h3>
                        <p className="text-[11px] text-white/80">{sim.area}</p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Shared-element flying image */}
          {flight && !flight.landed && (
            <img
              src={flight.place.photo700}
              alt=""
              aria-hidden="true"
              className="pointer-events-none fixed z-[80] object-cover shadow-warm-bar"
              style={{
                top: flight.targetRect ? flight.targetRect.top : flight.fromRect.top,
                left: flight.targetRect ? flight.targetRect.left : flight.fromRect.left,
                width: flight.targetRect ? flight.targetRect.width : flight.fromRect.width,
                height: flight.targetRect ? flight.targetRect.height : flight.fromRect.height,
                borderRadius: flight.targetRect ? 10 : 12,
                transition:
                  "top 900ms cubic-bezier(0.65,0,0.35,1), left 900ms cubic-bezier(0.65,0,0.35,1), width 900ms cubic-bezier(0.65,0,0.35,1), height 900ms cubic-bezier(0.65,0,0.35,1), border-radius 900ms cubic-bezier(0.65,0,0.35,1)",
              }}
            />
          )}
        </div>
      )}
    </section>
  );
}
