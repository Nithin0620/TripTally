"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Calendar, MapPin, Minus, Plus, Send, Users, ChevronLeft, ChevronRight } from "lucide-react";
import { CLOUD_IMAGE, HERO_SLIDES, RAIL_THUMBS } from "./data";

const WIPE_DURATION = 1250;
const AUTO_ADVANCE_MS = 5200;

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
const SHORT_MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const DAY_HEADERS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function formatShortDate(d: Date | null): string {
  if (!d) return "Add date";
  return `${SHORT_MONTHS[d.getMonth()]} ${d.getDate()}`;
}

function isSameDay(a: Date | null, b: Date | null): boolean {
  if (!a || !b) return false;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export default function CinematicHero() {
  const router = useRouter();

  // Slide & wipe state
  const [activeSlide, setActiveSlide] = useState(0);
  const [incomingSlide, setIncomingSlide] = useState<number | null>(null);
  const [wipeProgress, setWipeProgress] = useState(0);
  const [railCaptionVisible, setRailCaptionVisible] = useState(false);
  const [introReady, setIntroReady] = useState(false);

  // Viewport & scroll choreography
  const [vp, setVp] = useState({ w: 1440, h: 900 });
  const [scrollY, setScrollY] = useState(0);
  const [pointer, setPointer] = useState({ x: 0, y: 0 });
  const [kenBurnsScale, setKenBurnsScale] = useState(1.04);

  // Search bar state
  const [destination, setDestination] = useState("Bangkok");
  const [activeField, setActiveField] = useState<"dest" | "checkin" | "checkout" | "guests">("checkin");
  const [openPopover, setOpenPopover] = useState<"calendar" | "guests" | null>(null);
  const [checkIn, setCheckIn] = useState<Date | null>(null);
  const [checkOut, setCheckOut] = useState<Date | null>(null);
  const [calMonth, setCalMonth] = useState(() => new Date(2026, 11, 1));
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);

  const searchRef = useRef<HTMLDivElement>(null);
  const wipeRafRef = useRef<number | null>(null);
  const captionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Intro timings
  useEffect(() => {
    const t1 = setTimeout(() => setIntroReady(true), 250);
    const t2 = setTimeout(() => setRailCaptionVisible(true), 900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  // Viewport + scroll listeners
  useEffect(() => {
    const updateVp = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    const onScroll = () => setScrollY(window.scrollY);
    updateVp();
    onScroll();
    window.addEventListener("resize", updateVp, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("resize", updateVp);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Pointer parallax
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      setPointer({ x: nx, y: ny });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // Slow Ken Burns on active slide
  useEffect(() => {
    setKenBurnsScale(1.04);
    const start = performance.now();
    let rafId = 0;
    const tick = (now: number) => {
      const elapsedSec = Math.min((now - start) / 1000, 12);
      setKenBurnsScale(1.04 + elapsedSec * 0.0035);
      if (elapsedSec < 12) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeSlide]);

  // Close popovers on outside click
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const triggerWipe = useCallback(
    (targetIndex: number) => {
      if (targetIndex === activeSlide || incomingSlide !== null) return;
      if (wipeRafRef.current) cancelAnimationFrame(wipeRafRef.current);
      if (captionTimerRef.current) clearTimeout(captionTimerRef.current);

      setIncomingSlide(targetIndex);
      setWipeProgress(0);
      setRailCaptionVisible(false);

      captionTimerRef.current = setTimeout(() => {
        setRailCaptionVisible(true);
      }, 650);

      const start = performance.now();
      const step = (now: number) => {
        const raw = Math.min((now - start) / WIPE_DURATION, 1);
        setWipeProgress(easeInOutCubic(raw));
        if (raw < 1) {
          wipeRafRef.current = requestAnimationFrame(step);
        } else {
          setActiveSlide(targetIndex);
          setIncomingSlide(null);
          setWipeProgress(0);
        }
      };
      wipeRafRef.current = requestAnimationFrame(step);
    },
    [activeSlide, incomingSlide]
  );

  // Auto-advance every 5.2s
  useEffect(() => {
    const timer = setInterval(() => {
      const next = (activeSlide + 1) % HERO_SLIDES.length;
      triggerWipe(next);
    }, AUTO_ADVANCE_MS);
    return () => clearInterval(timer);
  }, [activeSlide, triggerWipe]);

  // Rail geometry calculations
  const heroH = Math.max(vp.h, 680);
  const activeThumbSize = Math.min(190, Math.max(96, vp.w * 0.113));
  const inactiveThumbSize = Math.min(92, Math.max(46, vp.w * 0.054));
  const thumbGap = Math.max(8, vp.w * 0.009);
  const railCenterX = vp.w * 0.855;
  const railStartTop = 74 + heroH * 0.085;

  const displayedSlideIndex = incomingSlide ?? activeSlide;
  const activeThumbId = HERO_SLIDES[displayedSlideIndex].thumbOrderIndex;

  const railPositions = useMemo(() => {
    let cursorY = railStartTop;
    return RAIL_THUMBS.map((thumb, idx) => {
      const isLit = idx === activeThumbId;
      const size = isLit ? activeThumbSize : inactiveThumbSize;
      const top = cursorY;
      cursorY += size + thumbGap;
      return {
        ...thumb,
        isLit,
        size,
        top,
        left: railCenterX - size / 2,
        centerY: top + size / 2,
      };
    });
  }, [activeThumbId, activeThumbSize, inactiveThumbSize, thumbGap, railCenterX, railStartTop]);

  const activeRailItem = railPositions[activeThumbId];
  const innerRingR = activeThumbSize / 2 + vp.w * 0.05;
  const outerRingR = activeThumbSize / 2 + vp.w * 0.108;
  const connectorWidth = Math.max(40, vp.w * 0.047);
  const connectorLeft = activeRailItem.left - vp.w * 0.008 - connectorWidth;
  const barHeight = Math.max(84, vp.w * 0.065);
  const captionRight = vp.w - connectorLeft + 16;

  // Calendar grid days (Monday first)
  const calendarDays = useMemo(() => {
    const year = calMonth.getFullYear();
    const month = calMonth.getMonth();
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = Array(startOffset).fill(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push(new Date(year, month, d));
    }
    return cells;
  }, [calMonth]);

  const handleDateClick = (day: Date) => {
    if (!checkIn || (checkIn && checkOut)) {
      setCheckIn(day);
      setCheckOut(null);
      setActiveField("checkout");
    } else if (day < checkIn) {
      setCheckIn(day);
      setCheckOut(null);
    } else {
      setCheckOut(day);
      setActiveField("guests");
      setOpenPopover("guests");
    }
  };

  const handleSearchSubmit = () => {
    setOpenPopover(null);
    const params = new URLSearchParams();
    if (destination.trim()) params.set("destination", destination.trim());
    if (checkIn) params.set("startDate", checkIn.toISOString().split("T")[0]);
    if (checkOut) params.set("endDate", checkOut.toISOString().split("T")[0]);
    params.set("adults", String(adults + children));
    router.push(`/ai-planner?${params.toString()}`);
  };

  // Scroll choreography values
  const stackLagY = scrollY * 0.42;
  const cloudRiseY = -scrollY * 0.38;
  const cloudScale = 1 + (0.35 * scrollY) / Math.max(vp.h, 1);
  const topCloudOpacity = Math.min(1, Math.max(0, scrollY / (0.45 * Math.max(vp.h, 1))));
  const railFade = Math.max(0, 1 - scrollY / (0.5 * Math.max(vp.h, 1)));

  // Wipe gradient mask for incoming slide
  const wipeRightStop = Math.max(0, wipeProgress * 135 - 35);
  const wipeMidStop = Math.max(0, wipeProgress * 135 - 17.5);
  const wipeLeftStop = Math.min(135, wipeProgress * 135);
  const incomingMask = `linear-gradient(to left, rgba(0,0,0,1) ${wipeRightStop}%, rgba(0,0,0,0.6) ${wipeMidStop}%, rgba(0,0,0,0) ${wipeLeftStop}%)`;
  const mistLeftPercent = 100 - wipeProgress * 115;
  const mistOpacity = Math.sin(Math.PI * wipeProgress) * 0.95;

  const totalGuests = adults + children;

  const renderSlide = (slideIdx: number, isIncoming: boolean) => {
    const slide = HERO_SLIDES[slideIdx];
    const scale = isIncoming
      ? 1.12 - 0.08 * wipeProgress
      : incomingSlide !== null
      ? 1.04 + 0.05 * wipeProgress
      : kenBurnsScale;
    const shiftX = isIncoming
      ? 2 * (1 - wipeProgress)
      : incomingSlide !== null
      ? -2 * wipeProgress
      : pointer.x * 0.6;
    const shiftY = incomingSlide !== null ? 0 : pointer.y * 0.5;

    return (
      <div
        key={`${slide.id}-${isIncoming ? "in" : "base"}`}
        className="absolute inset-0 overflow-hidden"
        style={
          isIncoming
            ? {
                zIndex: 4,
                WebkitMaskImage: incomingMask,
                maskImage: incomingMask,
              }
            : { zIndex: 2 }
        }
      >
        {/* Photo layer */}
        <div
          className="absolute -inset-[3%] bg-cover"
          style={{
            backgroundImage: `url("${slide.photo}")`,
            backgroundPosition: slide.photoPosition,
            transform: `translate3d(${shiftX}%, ${shiftY}%, 0) scale(${scale})`,
            transition: isIncoming ? "none" : "transform 0.2s ease-out",
          }}
        />

        {/* Mauve top tint behind nav */}
        <div
          aria-hidden="true"
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(180deg, rgba(84,64,74,0.42) 0%, rgba(84,64,74,0.08) 26%, transparent 46%)",
          }}
        />

        {/* Giant gradient-clipped title */}
        <h1
          className="absolute select-none font-bold uppercase tracking-[-0.02em] max-sm:!left-[6vw] max-sm:!text-[13vw] max-sm:!w-[80vw] max-sm:whitespace-normal"
          style={{
            left: slide.titleLeft,
            top: slide.titleTop,
            fontSize: slide.titleSize,
            lineHeight: slide.titleLineHeight || "0.9",
            whiteSpace: "nowrap",
          }}
        >
          {slide.titleLines.map((line, lineIdx) => (
            <span key={line} className="block overflow-hidden">
              <span
                className="inline-block bg-clip-text text-transparent"
                style={{
                  backgroundImage:
                    "linear-gradient(180deg, rgba(255,255,255,0.97) 0%, rgba(255,255,255,0.86) 36%, rgba(255,255,255,0.16) 100%)",
                  transform: introReady ? "translateY(0)" : "translateY(105%)",
                  transition: `transform 1.15s var(--out) ${lineIdx * 90}ms`,
                }}
              >
                {line}
              </span>
            </span>
          ))}
        </h1>
      </div>
    );
  };

  return (
    <section className="relative h-screen min-h-[680px] w-full overflow-hidden">
      {/* Slide stack with scroll lag */}
      <div
        className="absolute inset-0"
        style={{ transform: `translate3d(0, ${stackLagY}px, 0)` }}
      >
        {renderSlide(activeSlide, false)}
        {incomingSlide !== null && renderSlide(incomingSlide, true)}

        {/* Misty edge band during wipe */}
        {incomingSlide !== null && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 z-[6] w-[34vw]"
            style={{
              left: `${mistLeftPercent}%`,
              opacity: mistOpacity,
              background:
                "radial-gradient(closest-side, rgba(255,236,226,0.75) 0%, rgba(255,236,226,0) 100%)",
              filter: "blur(10px)",
            }}
          />
        )}
      </div>

      {/* Top flipped scroll cloud */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[-4%] z-[7] mix-blend-screen"
        style={{
          top: "-30%",
          height: "80%",
          opacity: topCloudOpacity,
          transform: `translate3d(0, ${-scrollY * 0.25}px, 0) scaleY(-1)`,
          backgroundImage: `url("${CLOUD_IMAGE}")`,
          backgroundSize: "cover",
          backgroundPosition: "center bottom",
          WebkitMaskImage:
            "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.85) 55%, rgba(0,0,0,0) 100%)",
          maskImage:
            "linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,0.85) 55%, rgba(0,0,0,0) 100%)",
        }}
      />

      {/* Bottom volumetric drifting cloud bank */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[-4%] bottom-[-6%] z-[7] h-[78%] mix-blend-screen"
        style={{
          transform: `translate3d(0, ${cloudRiseY}px, 0) scale(${cloudScale})`,
          transformOrigin: "center bottom",
        }}
      >
        <div
          className="cloud-drift-back absolute inset-0 bg-cover bg-bottom opacity-85"
          style={{
            backgroundImage: `url("${CLOUD_IMAGE}")`,
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 38%)",
            maskImage:
              "linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 38%)",
          }}
        />
        <div
          className="cloud-drift-front absolute inset-0 bg-cover bg-bottom"
          style={{
            backgroundImage: `url("${CLOUD_IMAGE}")`,
            WebkitMaskImage:
              "linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 38%)",
            maskImage:
              "linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,1) 38%)",
          }}
        />
      </div>

      {/* Bottom sunset peach fade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[8] h-[46%]"
        style={{
          background:
            "linear-gradient(180deg, rgba(247,217,198,0) 0%, rgba(247,217,198,0.45) 45%, rgba(247,217,198,0.92) 82%, #f7d9c6 100%)",
        }}
      />

      {/* Right Rail: concentric rings, thumbnails, connector & caption */}
      <div
        className="pointer-events-none absolute inset-0 z-[9]"
        style={{
          transform: `translate3d(0, ${scrollY * 0.2}px, 0)`,
          opacity: railFade,
        }}
      >
        {/* Inner & outer concentric rings */}
        {[innerRingR, outerRingR].map((radius, i) => (
          <div
            key={i}
            aria-hidden="true"
            className="absolute rounded-full border-[1.6px] border-white/50"
            style={{
              width: radius * 2,
              height: radius * 2,
              left: railCenterX - radius,
              top: activeRailItem.centerY - radius,
              opacity: introReady ? 1 : 0,
              transition:
                "top 0.9s var(--ease), left 0.9s var(--ease), width 0.9s var(--ease), height 0.9s var(--ease), opacity 0.9s ease",
            }}
          />
        ))}

        {/* 3 Thumbnails */}
        {railPositions.map((thumb, idx) => (
          <button
            key={thumb.id}
            type="button"
            onClick={() => triggerWipe(thumb.slideIndex)}
            aria-label={`View ${thumb.label}`}
            className="pointer-events-auto absolute rounded-full border-[3px] border-white/92 bg-cover bg-center hover:scale-[1.07]"
            style={{
              width: thumb.size,
              height: thumb.size,
              top: thumb.top,
              left: thumb.left,
              backgroundImage: `url("${thumb.image}")`,
              boxShadow: thumb.isLit
                ? "0 0 0 9px rgba(255,255,255,0.55), 0 10px 26px rgba(60,30,30,0.28)"
                : "0 10px 26px rgba(60,30,30,0.28)",
              transform: introReady ? "scale(1)" : "scale(0)",
              transition: `top 0.9s var(--ease), left 0.9s var(--ease), width 0.9s var(--ease), height 0.9s var(--ease), transform 0.65s var(--out) ${
                introReady ? 0 : 350 + idx * 140
              }ms, box-shadow 0.4s ease`,
            }}
          />
        ))}

        {/* Horizontal connector bar */}
        <div
          aria-hidden="true"
          className="hidden sm:block absolute h-[3px] rounded-full bg-white/95 origin-right"
          style={{
            width: connectorWidth,
            left: connectorLeft,
            top: activeRailItem.centerY - 1.5,
            transform: railCaptionVisible ? "scaleX(1)" : "scaleX(0)",
            transition:
              "transform 0.55s var(--out), top 0.9s var(--ease), left 0.9s var(--ease)",
          }}
        />

        {/* Caption block */}
        <div
          className="hidden sm:flex absolute items-start gap-4 text-right text-white"
          style={{
            right: captionRight,
            top: activeRailItem.centerY - barHeight / 2,
            transition: "top 0.9s var(--ease), right 0.9s var(--ease)",
          }}
        >
          <div
            className="overflow-hidden"
            style={{
              clipPath: railCaptionVisible ? "inset(0 0 0 0)" : "inset(0 100% 0 0)",
              transition: "clip-path 0.9s var(--out)",
            }}
          >
            <h2
              className="font-light text-white drop-shadow-[0_2px_12px_rgba(40,20,20,0.28)]"
              style={{ fontSize: "clamp(26px, 2.75vw, 40px)", lineHeight: 1.05 }}
            >
              {HERO_SLIDES[displayedSlideIndex].captionTitle}
            </h2>
            <p
              className="mt-2 max-w-[250px] ml-auto text-white/88 leading-relaxed drop-shadow-[0_1px_8px_rgba(40,20,20,0.25)]"
              style={{ fontSize: "clamp(12px, 1vw, 14.5px)" }}
            >
              {HERO_SLIDES[displayedSlideIndex].captionBody}
            </p>
          </div>

          <div
            aria-hidden="true"
            className="w-[3px] shrink-0 rounded-full bg-white/95 origin-top"
            style={{
              height: barHeight,
              transform: railCaptionVisible ? "scaleY(1)" : "scaleY(0)",
              transition: "transform 0.6s var(--out)",
            }}
          />
        </div>
      </div>

      {/* Floating Search Bar */}
      <div
        ref={searchRef}
        className="absolute left-1/2 z-[15] -translate-x-1/2 bottom-[16vh] sm:bottom-[calc(20vh+2px)] w-[min(900px,calc(100%-40px))]"
        style={{
          opacity: introReady ? 1 : 0,
          transform: introReady
            ? "translate(-50%, 0)"
            : "translate(-50%, 30px)",
          transition: "opacity 1s var(--out), transform 1s var(--out)",
        }}
      >
        <div className="relative rounded-[26px] bg-white/93 p-2.5 sm:px-3 sm:py-2 shadow-warm-bar backdrop-blur-md">
          <div className="grid grid-cols-2 sm:flex sm:h-[74px] items-center gap-1.5 sm:gap-1">
            {/* Destination */}
            <div
              onClick={() => {
                setActiveField("dest");
                setOpenPopover(null);
              }}
              className={`sm:flex-[1.35] flex items-center gap-3 rounded-[14px] px-3.5 py-2.5 sm:h-[72px] transition-all cursor-pointer ${
                activeField === "dest"
                  ? "bg-white shadow-warm-tile"
                  : "hover:bg-white/80"
              }`}
            >
              <MapPin className="h-4 w-4 shrink-0 text-brand-muted" strokeWidth={1.6} />
              <div className="min-w-0 flex-1">
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="Destination"
                  aria-label="Choose the destination"
                  className="w-full bg-transparent text-[17px] sm:text-[20px] font-medium text-brand-ink placeholder:text-brand-light outline-none"
                />
                <p className="truncate text-[12px] sm:text-[13px] text-brand-muted">
                  Choose the destination
                </p>
              </div>
            </div>

            {/* Check in */}
            <button
              type="button"
              onClick={() => {
                setActiveField("checkin");
                setOpenPopover(openPopover === "calendar" && activeField === "checkin" ? null : "calendar");
              }}
              className={`sm:flex-1 flex items-center gap-3 rounded-[14px] px-3.5 py-2.5 sm:h-[72px] text-left transition-all ${
                activeField === "checkin"
                  ? "bg-white shadow-warm-tile"
                  : "hover:bg-white/80"
              }`}
            >
              <Calendar className="h-4 w-4 shrink-0 text-brand-muted" strokeWidth={1.6} />
              <div className="min-w-0">
                <p className="text-[17px] sm:text-[20px] font-medium text-brand-ink leading-tight">
                  Check in
                </p>
                <p className="truncate text-[12px] sm:text-[13px] text-brand-muted">
                  {formatShortDate(checkIn)}
                </p>
              </div>
            </button>

            {/* Check out */}
            <button
              type="button"
              onClick={() => {
                setActiveField("checkout");
                setOpenPopover(openPopover === "calendar" && activeField === "checkout" ? null : "calendar");
              }}
              className={`sm:flex-1 flex items-center gap-3 rounded-[14px] px-3.5 py-2.5 sm:h-[72px] text-left transition-all ${
                activeField === "checkout"
                  ? "bg-white shadow-warm-tile"
                  : "hover:bg-white/80"
              }`}
            >
              <Calendar className="h-4 w-4 shrink-0 text-brand-muted" strokeWidth={1.6} />
              <div className="min-w-0">
                <p className="text-[17px] sm:text-[20px] font-medium text-brand-ink leading-tight">
                  Check out
                </p>
                <p className="truncate text-[12px] sm:text-[13px] text-brand-muted">
                  {formatShortDate(checkOut)}
                </p>
              </div>
            </button>

            {/* Visitors */}
            <button
              type="button"
              onClick={() => {
                setActiveField("guests");
                setOpenPopover(openPopover === "guests" ? null : "guests");
              }}
              className={`sm:flex-1 flex items-center gap-3 rounded-[14px] px-3.5 py-2.5 sm:h-[72px] text-left transition-all ${
                activeField === "guests"
                  ? "bg-white shadow-warm-tile"
                  : "hover:bg-white/80"
              }`}
            >
              <Users className="h-4 w-4 shrink-0 text-brand-muted" strokeWidth={1.6} />
              <div className="min-w-0">
                <p className="text-[17px] sm:text-[20px] font-medium text-brand-ink leading-tight">
                  Visitors
                </p>
                <p className="truncate text-[12px] sm:text-[13px] text-brand-muted">
                  {totalGuests > 0 ? `${totalGuests} ${totalGuests === 1 ? "guest" : "guests"}` : "Add guests"}
                </p>
              </div>
            </button>

            {/* Send CTA */}
            <button
              type="button"
              onClick={handleSearchSubmit}
              aria-label="Plan trip with AI"
              className="col-span-2 sm:col-span-1 flex h-11 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-[11px] bg-brand-ink text-white transition-transform duration-200 hover:scale-110 hover:-rotate-6 sm:ml-2"
            >
              <Send className="h-4 w-4" strokeWidth={1.8} />
              <span className="ml-2 text-sm font-semibold sm:hidden">Plan Trip</span>
            </button>
          </div>

          {/* Calendar Popover */}
          {openPopover === "calendar" && (
            <div className="absolute left-1/2 bottom-[calc(100%+12px)] z-30 w-[300px] -translate-x-1/2 rounded-[18px] bg-white p-4 shadow-warm-bar border border-brand-ink/8 animate-[fadeIn_0.2s_ease-out]">
              <div className="mb-3 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() =>
                    setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() - 1, 1))
                  }
                  className="rounded-full p-1.5 text-brand-muted hover:bg-brand-bg-soft hover:text-brand-ink"
                  aria-label="Previous month"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <span className="text-sm font-semibold text-brand-ink">
                  {MONTH_NAMES[calMonth.getMonth()]} {calMonth.getFullYear()}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCalMonth(new Date(calMonth.getFullYear(), calMonth.getMonth() + 1, 1))
                  }
                  className="rounded-full p-1.5 text-brand-muted hover:bg-brand-bg-soft hover:text-brand-ink"
                  aria-label="Next month"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-brand-light mb-1">
                {DAY_HEADERS.map((d) => (
                  <div key={d} className="h-7 flex items-center justify-center">
                    {d}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
                {calendarDays.map((day, idx) => {
                  if (!day) return <div key={`empty-${idx}`} className="h-[34px]" />;
                  const isStart = isSameDay(day, checkIn);
                  const isEnd = isSameDay(day, checkOut);
                  const inRange =
                    checkIn && checkOut && day > checkIn && day < checkOut;
                  const disabled = Boolean(checkIn && !checkOut && day < checkIn);

                  return (
                    <button
                      key={day.toISOString()}
                      type="button"
                      disabled={disabled}
                      onClick={() => handleDateClick(day)}
                      className={`h-[34px] w-full flex items-center justify-center rounded-lg font-medium transition-colors ${
                        isStart || isEnd
                          ? "bg-brand-ink text-white font-semibold"
                          : inRange
                          ? "bg-brand-bg-mid text-brand-ink rounded-none"
                          : disabled
                          ? "text-brand-light/40 cursor-not-allowed"
                          : "text-brand-ink hover:bg-brand-bg-soft"
                      }`}
                    >
                      {day.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Guests Popover */}
          {openPopover === "guests" && (
            <div className="absolute right-0 bottom-[calc(100%+12px)] z-30 w-[280px] rounded-[18px] bg-white p-5 shadow-warm-bar border border-brand-ink/8">
              <div className="flex items-center justify-between py-2 border-b border-brand-ink/8">
                <div>
                  <p className="text-sm font-semibold text-brand-ink">Adults</p>
                  <p className="text-xs text-brand-muted">Ages 13 or above</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setAdults((a) => Math.max(1, a - 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-brand-ink/20 text-brand-ink hover:border-brand-ink"
                    aria-label="Decrease adults"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-4 text-center text-sm font-semibold">{adults}</span>
                  <button
                    type="button"
                    onClick={() => setAdults((a) => Math.min(16, a + 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-brand-ink/20 text-brand-ink hover:border-brand-ink"
                    aria-label="Increase adults"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3">
                <div>
                  <p className="text-sm font-semibold text-brand-ink">Children</p>
                  <p className="text-xs text-brand-muted">Ages 2–12</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setChildren((c) => Math.max(0, c - 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-brand-ink/20 text-brand-ink hover:border-brand-ink"
                    aria-label="Decrease children"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-4 text-center text-sm font-semibold">{children}</span>
                  <button
                    type="button"
                    onClick={() => setChildren((c) => Math.min(12, c + 1))}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-brand-ink/20 text-brand-ink hover:border-brand-ink"
                    aria-label="Increase children"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        @keyframes cloudDriftFront {
          0% {
            transform: translate3d(-2.5%, 0, 0);
          }
          100% {
            transform: translate3d(2.5%, 0, 0);
          }
        }
        @keyframes cloudDriftBack {
          0% {
            transform: scaleX(-1) translate3d(-3%, 0, 0);
          }
          100% {
            transform: scaleX(-1) translate3d(3%, -4%, 0);
          }
        }
        .cloud-drift-front {
          animation: cloudDriftFront 26s ease-in-out infinite alternate;
        }
        .cloud-drift-back {
          animation: cloudDriftBack 34s ease-in-out infinite alternate;
        }
      `}</style>
    </section>
  );
}
