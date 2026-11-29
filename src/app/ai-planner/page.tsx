"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import NeuInput from "@/components/ui/NeuInput";
import Button from "@/components/ui/Button";
import Toast from "@/components/ui/Toast";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/useToast";
import {
  Sparkles,
  MapPin,
  Calendar,
  DollarSign,
  Loader2,
  ArrowRight,
  ChevronLeft,
  Clock,
  Compass,
  Lightbulb,
  CheckCircle2,
  Share2,
  Layers,
  Check,
  RefreshCw,
  CloudSun,
  Train,
  Hotel,
  AlertTriangle,
  Bookmark,
  Users
} from "lucide-react";

type Step = "destination" | "details" | "result";

interface Activity {
  time: string;
  title: string;
  description: string;
  location?: string;
  estimated_cost?: string;
}

interface DayPlan {
  day: number;
  title: string;
  activities: Activity[];
}

interface PlaceOverview {
  name: string;
  area?: string;
  duration_minutes?: number;
  description?: string;
}

interface ItinerarySlotView {
  start_time: string;
  end_time: string;
  place: string;
  area?: string;
  notes?: string;
  kind?: string;
}

interface ItineraryDayView {
  day: number;
  date?: string;
  title: string;
  slots: ItinerarySlotView[];
}

interface TransportCardView {
  mode: string;
  provider: string;
  from: string;
  to: string;
  duration_minutes: number;
  price: number | null;
  currency: string;
  notes: string;
}

interface HotelCardView {
  name: string;
  description: string;
  price_range: string;
  image?: string;
}

interface RentalCardView {
  company: string;
  vehicle_type: string;
  price_per_day: number | null;
  currency: string;
  notes: string;
}

interface PlanResult {
  destination: string;
  duration: string;
  budget: string;
  overview: string;
  days: DayPlan[];
  tips: string[];
  estimated_total_budget: string;
  planId?: string;
  version?: number;
  status?: string;
  warning?: string;
  currency?: string;
  itinerary?: {
    destination?: string;
    num_days?: number;
    places?: PlaceOverview[];
    days?: ItineraryDayView[];
    error?: string | null;
  };
  transport?: TransportCardView[];
  weather?: {
    location?: string;
    date?: string;
    temperature_celsius?: number | null;
    condition?: string;
    humidity?: number | null;
    wind_kph?: number | null;
  };
  hotels?: HotelCardView[];
  rentals?: RentalCardView[];
  meta?: Record<string, unknown>;
}

interface PlanVersion {
  version: number;
  instruction: string;
  createdAt: string;
}

interface TravelStyleProfileView {
  vibes: string[];
  interests: string[];
  budget?: string;
  notes?: string;
  updated_at?: string;
}

const vibeOptions = [
  { value: "adventure", label: "Alpine & Trekking", emoji: "🏔️" },
  { value: "relaxation", label: "Seaside & Wellness", emoji: "🏖️" },
  { value: "cultural", label: "Heritage & Culture", emoji: "🏛️" },
  { value: "culinary", label: "Culinary & Wine", emoji: "🍷" },
  { value: "luxury", label: "Boutique Luxury", emoji: "✨" },
  { value: "budget", label: "Backpacker Discovery", emoji: "🎒" },
];

const popularDestinations = [
  "Swiss Alps, Switzerland",
  "Kyoto, Japan",
  "Amalfi Coast, Italy",
  "Reykjavik, Iceland",
  "Banff, Canada",
  "Goa, India"
];

export default function AIPlannerPage() {
  const [step, setStep] = useState<Step>("destination");
  const [destination, setDestination] = useState("");
  const [origin, setOrigin] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [numDays, setNumDays] = useState("");
  const [adults, setAdults] = useState("2");
  const [cabinClass, setCabinClass] = useState("economy");
  const [currency, setCurrency] = useState("INR");
  const [interests, setInterests] = useState("");
  const [includeHotels, setIncludeHotels] = useState(true);
  const [includeRentals, setIncludeRentals] = useState(false);
  const [duration, setDuration] = useState("5 days");
  const [budget, setBudget] = useState("Moderate (~$1,500)");
  const [vibe, setVibe] = useState("adventure");
  const [generating, setGenerating] = useState(false);
  const [result, setResult] = useState<PlanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creatingTrip, setCreatingTrip] = useState(false);
  const [refining, setRefining] = useState(false);
  const [savingVersion, setSavingVersion] = useState(false);
  const [refinementInstruction, setRefinementInstruction] = useState("");
  const [versions, setVersions] = useState<PlanVersion[]>([]);
  const [travelStyleProfile, setTravelStyleProfile] = useState<TravelStyleProfileView | null>(null);
  const [savingTravelStyle, setSavingTravelStyle] = useState(false);

  const { user } = useAuth();
  const router = useRouter();
  const { toasts, showToast, removeToast } = useToast();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const heroDestination = params.get("destination");
    const heroStyle = params.get("style")?.trim().toLowerCase();
    const heroBudget = params.get("budget")?.trim();
    const heroCurrency = params.get("currency")?.trim().toUpperCase();

    if (heroDestination) setDestination(heroDestination);
    if (heroStyle && vibeOptions.some((option) => option.value === heroStyle)) {
      setVibe(heroStyle);
    }
    if (heroBudget) {
      setBudget(heroBudget.includes("(") ? heroBudget : `${heroBudget} (~$1,500)`);
    }
    if (heroCurrency && ["INR", "USD", "EUR", "GBP", "CAD", "AUD", "JPY"].includes(heroCurrency)) {
      setCurrency(heroCurrency);
    }
    if (params.get("origin")) setOrigin(params.get("origin") ?? "");
    if (params.get("startDate")) setStartDate(params.get("startDate") ?? "");
    if (params.get("endDate")) setEndDate(params.get("endDate") ?? "");
    if (params.get("numDays")) setNumDays(params.get("numDays") ?? "");
    if (params.get("adults")) setAdults(params.get("adults") ?? "2");
    if (params.get("interests")) setInterests(params.get("interests") ?? "");
  }, []);

  const applyTravelStyleProfile = (profile: TravelStyleProfileView) => {
    if (profile.vibes[0]) setVibe(profile.vibes[0]);
    if (profile.interests.length) setInterests(profile.interests.join(", "));
    if (profile.budget) setBudget(profile.budget);
  };

  useEffect(() => {
    if (!user) return;
    let cancelled = false;

    fetch("/api/ai/travel-style", { credentials: "include" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data?.success || !data.profile) return;
        const profile = data.profile as TravelStyleProfileView;
        setTravelStyleProfile(profile);
        applyTravelStyleProfile(profile);
      })
      .catch(() => undefined);

    return () => {
      cancelled = true;
    };
  }, [user]);

  const handleSaveTravelStyle = async () => {
    if (!user) {
      showToast("Sign in to save your travel style", "error");
      return;
    }

    setSavingTravelStyle(true);
    try {
      const res = await fetch("/api/ai/travel-style", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          vibes: [vibe],
          interests: interests
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
          budget: budget || undefined,
          notes: travelStyleProfile?.notes,
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error ?? "Could not save travel style");
      }

      setTravelStyleProfile(data.profile as TravelStyleProfileView);
      showToast("Travel style saved for future plans", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Could not save travel style", "error");
    } finally {
      setSavingTravelStyle(false);
    }
  };

  const toolSources =
    result?.meta?.toolSources && typeof result.meta.toolSources === "object"
      ? (result.meta.toolSources as Record<string, unknown>)
      : null;
  const dataSources = toolSources ? Object.entries(toolSources) : [];

  const handleDestinationNext = () => {
    if (destination.trim().length >= 2) {
      setStep("details");
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError(null);

    try {
      const planId = crypto.randomUUID();
      const res = await fetch("/api/ai/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          destination: destination.trim(),
          from_location: origin.trim() || undefined,
          travel_date: startDate || undefined,
          return_date: endDate || undefined,
          num_days: numDays ? Number(numDays) : undefined,
          adults: adults ? Number(adults) : undefined,
          cabin_class: cabinClass,
          currency,
          include_hotels: includeHotels,
          include_rentals: includeRentals,
          interests: interests
            .split(",")
            .map((item) => item.trim())
            .filter(Boolean),
          duration: duration || undefined,
          budget: budget || undefined,
          vibe: vibe || undefined,
          planId,
        }),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to generate plan");
      }

      setResult({
        ...data.plan,
        planId: data.meta?.planId || planId,
        version: 0,
        status: data.status,
        warning: data.error,
        currency: data.meta?.currency || currency,
        itinerary: data.itinerary,
        transport: data.transport,
        weather: data.weather,
        hotels: data.hotels,
        rentals: data.rentals,
        meta: data.meta,
      });
      setVersions([]);
      setRefinementInstruction("");
      setStep("result");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setGenerating(false);
    }
  };

  const loadVersions = async (planId: string) => {
    try {
      const res = await fetch(`/api/ai/plans/${planId}`, {
        credentials: "include",
      });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success && Array.isArray(data.versions)) {
        setVersions(data.versions);
      }
    } catch {
      setVersions([]);
    }
  };

  const handleRegenerate = async () => {
    await handleGenerate();
  };

  const handleSaveVersion = async () => {
    if (!user) {
      router.push("/login?redirect=/ai-planner");
      return;
    }

    if (!result?.planId) return;

    setSavingVersion(true);
    try {
      const res = await fetch("/api/ai/plan/version", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          planId: result.planId,
          plan: result,
          itinerary: result.itinerary,
          instruction: refinementInstruction.trim() || "Manual version save",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save version");
      }

      setResult((current) =>
        current ? { ...current, version: data.version } : current
      );
      setRefinementInstruction("");
      await loadVersions(data.planId);
      showToast(`Version ${data.version} saved`, "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save version", "error");
    } finally {
      setSavingVersion(false);
    }
  };

  const handleRefine = async () => {
    if (!user) {
      router.push("/login?redirect=/ai-planner");
      return;
    }

    if (!result?.planId || refinementInstruction.trim().length < 3) {
      showToast("Enter a refinement request with at least 3 characters", "error");
      return;
    }

    setRefining(true);
    try {
      const res = await fetch("/api/ai/plan/refine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          planId: result.planId,
          instruction: refinementInstruction.trim(),
          plan: result,
          itinerary: result.itinerary,
          transport: result.transport,
          weather: result.weather,
          currency: result.currency || "INR",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to refine plan");
      }

      setResult((current) =>
        current
          ? {
              ...current,
              ...data.plan,
              planId: data.planId,
              version: data.version,
              itinerary: data.itinerary ?? current.itinerary,
            }
          : current
      );
      setRefinementInstruction("");
      await loadVersions(data.planId);
      showToast("Plan refined and saved as a new version", "success");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to refine plan", "error");
    } finally {
      setRefining(false);
    }
  };

  const handleCreateTrip = async () => {
    if (!user) {
      router.push("/login?redirect=/ai-planner");
      return;
    }

    if (!result) return;

    setCreatingTrip(true);
    try {
      const res = await fetch("/api/ai/plan/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          planId: result.planId,
          plan: result,
          itinerary: result.itinerary,
          transport: result.transport,
          weather: result.weather,
          startDate: new Date().toISOString().split("T")[0],
          currency: result.currency || "INR",
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || "Failed to save trip");
      }

      setResult((current) =>
        current ? { ...current, planId: data.planId } : current
      );
      showToast(
        `Trip & ${data.activityCount} activities saved! Opening itinerary...`,
        "success"
      );
      setTimeout(() => router.push(`/trips/${data.tripId}`), 800);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to create trip",
        "error"
      );
    } finally {
      setCreatingTrip(false);
    }
  };

  const handleStartOver = () => {
    setStep("destination");
    setDestination("");
    setResult(null);
    setVersions([]);
    setRefinementInstruction("");
    setError(null);
  };

  return (
    <main className="min-h-screen pt-28 pb-20 px-4 sm:px-6 lg:px-8 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="text-center max-w-2xl mx-auto mb-10">
        <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50/80 px-3.5 py-1 text-xs font-bold text-blue-700 mb-4">
          <Sparkles className="h-3.5 w-3.5 text-blue-600" />
          <span>Autonomous AI Itinerary Engine</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight">
          Bespoke Itinerary Studio
        </h1>
        <p className="text-sm sm:text-base text-slate-600 mt-2">
          Tell us where you want to go. Our AI crafts optimized daily routes, estimated budgets, and local gems in seconds.
        </p>
      </div>

      {/* Modern Stepper Indicator */}
      <div className="flex items-center justify-center gap-3 mb-10">
        {[
          { key: "destination", num: 1, label: "Destination" },
          { key: "details", num: 2, label: "Preferences" },
          { key: "result", num: 3, label: "Itinerary" },
        ].map((s, idx) => {
          const stepOrder = ["destination", "details", "result"];
          const isCurrent = step === s.key;
          const isCompleted = stepOrder.indexOf(step) > idx;

          return (
            <div key={s.key} className="flex items-center gap-3">
              <div
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                  isCurrent
                    ? "bg-slate-900 text-white shadow-sm"
                    : isCompleted
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-slate-100 text-slate-400"
                }`}
              >
                <span className="flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-black">
                  {isCompleted ? <Check className="h-3 w-3 text-emerald-700" /> : s.num}
                </span>
                <span>{s.label}</span>
              </div>
              {idx < 2 && <div className="h-0.5 w-6 bg-slate-200" />}
            </div>
          );
        })}
      </div>

      {/* Step Content Container */}
      <div className="max-w-3xl mx-auto">
        <AnimatePresence mode="wait">
          {/* STEP 1: Destination Selection */}
          {step === "destination" && (
            <motion.div
              key="destination"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="rounded-3xl border border-slate-200/90 bg-white/90 p-6 sm:p-8 shadow-xl backdrop-blur-md"
            >
              <div className="mb-6">
                <h2 className="text-xl font-bold text-slate-900">Where are you heading?</h2>
                <p className="text-xs text-slate-500 mt-1">
                  Type any city, region, or country in the world.
                </p>
              </div>

              <div className="mb-6">
                <NeuInput
                  icon={<MapPin className="h-4 w-4" />}
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Dolomite Mountains, Tokyo, Banff National Park..."
                  onKeyDown={(e) => e.key === "Enter" && handleDestinationNext()}
                  className="py-3 text-base"
                  autoFocus
                />
              </div>

              {/* Popular Destination Chips */}
              <div className="mb-8">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                  Trending Destinations
                </p>
                <div className="flex flex-wrap gap-2">
                  {popularDestinations.map((dest) => (
                    <button
                      key={dest}
                      type="button"
                      onClick={() => setDestination(dest)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition border ${
                        destination === dest
                          ? "bg-blue-50 border-blue-300 text-blue-700"
                          : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                      }`}
                    >
                      {dest}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end pt-4 border-t border-slate-100">
                <Button
                  variant="primary"
                  onClick={handleDestinationNext}
                  disabled={destination.trim().length < 2}
                  className="px-6 gap-2"
                >
                  <span>Continue</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          )}

          {/* STEP 2: Preferences & Style */}
          {step === "details" && (
            <motion.div
              key="details"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.25 }}
              className="rounded-3xl border border-slate-200/90 bg-white/90 p-6 sm:p-8 shadow-xl backdrop-blur-md"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Customize Expedition</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Destination: <strong className="text-slate-800">{destination}</strong></p>
                </div>
                <button
                  onClick={() => setStep("destination")}
                  className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span>Change</span>
                </button>
              </div>

              <div className="space-y-6">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <NeuInput
                    label="Starting From"
                    icon={<MapPin className="h-4 w-4" />}
                    type="text"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    placeholder="e.g. Bengaluru, India"
                  />
                  <NeuInput
                    label="Trip Duration"
                    icon={<Calendar className="h-4 w-4" />}
                    type="text"
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                    placeholder="e.g. 5 days, 1 week"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <NeuInput
                    label="Travel Date"
                    icon={<Calendar className="h-4 w-4" />}
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                  />
                  <NeuInput
                    label="Return Date"
                    icon={<Calendar className="h-4 w-4" />}
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                  />
                  <NeuInput
                    label="Days"
                    icon={<Layers className="h-4 w-4" />}
                    type="number"
                    min={1}
                    max={30}
                    value={numDays}
                    onChange={(e) => setNumDays(e.target.value)}
                    placeholder="5"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <NeuInput
                    label="Adults"
                    icon={<Users className="h-4 w-4" />}
                    type="number"
                    min={1}
                    max={20}
                    value={adults}
                    onChange={(e) => setAdults(e.target.value)}
                  />
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
                      Cabin Class
                    </label>
                    <select
                      value={cabinClass}
                      onChange={(e) => setCabinClass(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    >
                      <option value="economy">Economy</option>
                      <option value="premium_economy">Premium economy</option>
                      <option value="business">Business</option>
                      <option value="first">First</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-700">
                      Currency
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                    >
                      {["INR", "USD", "EUR", "GBP", "CAD", "AUD", "JPY"].map((code) => (
                        <option key={code} value={code}>{code}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <NeuInput
                    label="Estimated Budget"
                    icon={<DollarSign className="h-4 w-4" />}
                    type="text"
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder="e.g. $1,500 total, moderate"
                  />
                  <NeuInput
                    label="Interests"
                    icon={<Compass className="h-4 w-4" />}
                    type="text"
                    value={interests}
                    onChange={(e) => setInterests(e.target.value)}
                    placeholder="food, hiking, museums"
                  />
                </div>

                <div className="flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => setIncludeHotels((current) => !current)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                      includeHotels
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    {includeHotels ? "✓ " : ""}Hotels
                  </button>
                  <button
                    type="button"
                    onClick={() => setIncludeRentals((current) => !current)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                      includeRentals
                        ? "border-blue-600 bg-blue-50 text-blue-700"
                        : "border-slate-200 bg-white text-slate-600"
                    }`}
                  >
                    {includeRentals ? "✓ " : ""}Car rentals
                  </button>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Travel Vibe & Focus
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                    {vibeOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setVibe(opt.value)}
                        className={`p-3 rounded-xl text-left border transition-all ${
                          vibe === opt.value
                            ? "border-blue-600 bg-blue-50/70 shadow-sm"
                            : "border-slate-200 bg-white hover:border-slate-300"
                        }`}
                      >
                        <span className="text-lg block mb-1">{opt.emoji}</span>
                        <span className="text-xs font-bold text-slate-900 block">{opt.label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
                    <div>
                      <p className="text-xs font-bold text-slate-800">Travel Style Quiz</p>
                      <p className="text-[11px] text-slate-500">
                        {travelStyleProfile?.updated_at
                          ? `Saved ${new Date(travelStyleProfile.updated_at).toLocaleDateString()}`
                          : "Save your vibe and interests for future plans"}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleSaveTravelStyle}
                      disabled={savingTravelStyle}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-600 bg-white px-3 py-2 text-xs font-bold text-blue-700 transition hover:bg-blue-50 disabled:opacity-60"
                    >
                      {savingTravelStyle ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Bookmark className="h-3.5 w-3.5" />
                      )}
                      <span>{savingTravelStyle ? "Saving..." : "Save my style"}</span>
                    </button>
                  </div>
                </div>
              </div>

              {error && (
                <div className="mt-4 bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs font-semibold text-rose-700">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between pt-6 border-t border-slate-100 mt-6">
                <button
                  type="button"
                  onClick={() => setStep("destination")}
                  className="text-xs font-bold text-slate-600 hover:text-slate-900 px-3 py-2"
                >
                  Back
                </button>
                <Button
                  variant="primary"
                  onClick={handleGenerate}
                  disabled={generating}
                  className="px-6 gap-2"
                >
                  {generating ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Synthesizing Plan...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="h-4 w-4 text-amber-300" />
                      <span>Generate Full Itinerary</span>
                    </>
                  )}
                </Button>
              </div>
            </motion.div>
          )}

          {/* STEP 3: Generated Itinerary Result */}
          {step === "result" && result && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -15 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              {/* Executive Summary Card */}
              <div className="rounded-3xl border border-slate-200/90 bg-white/95 p-6 sm:p-8 shadow-xl backdrop-blur-md">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold mb-1.5">
                      ✓ AI Plan Generated{result.version ? ` · v${result.version}` : ""}
                    </span>
                    <h2 className="text-2xl font-black text-slate-900">
                      Expedition to {result.destination}
                    </h2>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      variant="secondary"
                      onClick={handleRegenerate}
                      disabled={generating}
                      className="text-xs py-2 px-3 gap-1.5"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Regenerate</span>
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={handleSaveVersion}
                      disabled={savingVersion}
                      className="text-xs py-2 px-3 gap-1.5"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      <span>{savingVersion ? "Saving..." : "Save version"}</span>
                    </Button>
                    <Button
                      variant="primary"
                      onClick={handleCreateTrip}
                      disabled={creatingTrip}
                      className="text-xs py-2 px-4 gap-1.5"
                    >
                      {creatingTrip ? (
                        <>
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          <span>Creating Trip...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-300" />
                          <span>Create trip</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                <p className="text-sm text-slate-600 mt-4 leading-relaxed font-medium">
                  {result.overview}
                </p>

                {/* Quick Info Grid */}
                <div className="grid grid-cols-3 gap-3 mt-6 pt-6 border-t border-slate-100 text-center">
                  <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-xl">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Duration</span>
                    <span className="text-sm font-bold text-slate-900 mt-0.5 block">{result.duration}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-xl">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Est. Budget</span>
                    <span className="text-sm font-bold text-emerald-700 mt-0.5 block">{result.estimated_total_budget || result.budget}</span>
                  </div>
                  <div className="bg-slate-50 border border-slate-200/70 p-3 rounded-xl">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Activities</span>
                    <span className="text-sm font-bold text-blue-700 mt-0.5 block">
                      {result.days.reduce((acc, d) => acc + d.activities.length, 0)} stops
                    </span>
                  </div>
                </div>

                <div className="mt-6 pt-6 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                        <span>Refine this plan</span>
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {result.version
                          ? `Version ${result.version} saved. Refinements create a new version.`
                          : "Ask for adjustments such as slower days, foodie stops, or a tighter budget."}
                      </p>
                    </div>
                    <Button
                      variant="secondary"
                      onClick={handleRefine}
                      disabled={refining || refinementInstruction.trim().length < 3}
                      className="text-xs py-2 px-3 gap-1.5"
                    >
                      {refining ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" />
                      )}
                      <span>{refining ? "Refining..." : "Refine"}</span>
                    </Button>
                  </div>
                  <NeuInput
                    label="Refinement request"
                    icon={<Compass className="h-4 w-4" />}
                    value={refinementInstruction}
                    onChange={(e) => setRefinementInstruction(e.target.value)}
                    placeholder="e.g. Make day 2 more relaxed and add vegetarian restaurants"
                  />
                  <div className="flex flex-wrap gap-2 mt-3">
                    <Button
                      variant="secondary"
                      onClick={handleRefine}
                      disabled={refining || refinementInstruction.trim().length < 3}
                      className="text-xs py-2 px-3 gap-1.5"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>Refine plan</span>
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={handleSaveVersion}
                      disabled={savingVersion}
                      className="text-xs py-2 px-3 gap-1.5"
                    >
                      <Bookmark className="h-3.5 w-3.5" />
                      <span>Save version</span>
                    </Button>
                  </div>
                </div>

                {(result.warning || result.itinerary?.error) && (
                  <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-2.5">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold text-amber-900">Some data is partial</p>
                      <p className="text-[11px] text-amber-900/80 mt-1">
                        {[result.warning, result.itinerary?.error].filter(Boolean).join(" | ")}
                      </p>
                    </div>
                  </div>
                )}

                {dataSources.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Data sources
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {dataSources.map(([tool, source]) => (
                        <span
                          key={tool}
                          className="px-2.5 py-1 rounded-full bg-slate-100 text-[11px] font-semibold text-slate-700"
                        >
                          {tool}: {String(source)}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {versions.length > 0 && (
                  <div className="mt-6 pt-6 border-t border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Saved versions
                    </p>
                    <div className="space-y-2">
                      {versions.map((version) => (
                        <div
                          key={version.version}
                          className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2"
                        >
                          <span className="text-xs font-bold text-slate-800">
                            v{version.version}: {version.instruction}
                          </span>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {new Date(version.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Day by Day Timeline */}
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="h-4 w-4 text-blue-600" />
                  <span>Daily Itinerary Schedule</span>
                </h3>

                {result.days.map((day) => (
                  <div key={day.day} className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm">
                    <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600 text-white text-xs font-bold">
                          D{day.day}
                        </span>
                        <h4 className="font-bold text-slate-900 text-sm sm:text-base">{day.title}</h4>
                      </div>
                      <span className="text-xs text-slate-400 font-medium">
                        {day.activities.length} activities
                      </span>
                    </div>

                    <div className="space-y-3">
                      {day.activities.map((activity, aIdx) => (
                        <div
                          key={aIdx}
                          className="flex items-start gap-3 p-3 rounded-xl bg-slate-50/70 border border-slate-100 hover:bg-slate-100/70 transition"
                        >
                          <div className="flex items-center gap-1 text-[11px] font-mono font-bold text-blue-700 bg-blue-100/70 px-2 py-0.5 rounded shrink-0 mt-0.5">
                            <Clock className="h-3 w-3" />
                            <span>{activity.time}</span>
                          </div>
                          <div className="flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <h5 className="text-xs sm:text-sm font-bold text-slate-900">
                                {activity.title}
                              </h5>
                              {activity.estimated_cost && (
                                <span className="text-[11px] font-bold text-emerald-700 shrink-0">
                                  {activity.estimated_cost}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                              {activity.description}
                            </p>
                            {activity.location && (
                              <div className="flex items-center gap-1 text-[11px] text-slate-400 font-medium mt-1.5">
                                <MapPin className="h-3 w-3 text-slate-400" />
                                <span>{activity.location}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {result.itinerary?.places && result.itinerary.places.length > 0 && (
                <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-blue-600" />
                    Places overview
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {result.itinerary.places.map((place, index) => (
                      <div key={`${place.name}-${index}`} className="rounded-xl border border-slate-100 bg-slate-50 p-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900">{place.name}</p>
                          {place.duration_minutes ? (
                            <span className="text-[10px] font-bold text-blue-700">
                              {place.duration_minutes} min
                            </span>
                          ) : null}
                        </div>
                        {place.area && (
                          <p className="text-[10px] font-semibold text-slate-400 mt-1">{place.area}</p>
                        )}
                        {place.description && (
                          <p className="text-[11px] text-slate-600 mt-1.5">{place.description}</p>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {result.itinerary?.days && result.itinerary.days.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Clock className="h-4 w-4 text-blue-600" />
                    <span>Dated time slots</span>
                  </h3>
                  {result.itinerary.days.map((day) => (
                    <div key={`slot-${day.day}`} className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm">
                      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-100 mb-3">
                        <h4 className="text-sm font-bold text-slate-900">Day {day.day}: {day.title}</h4>
                        {day.date && (
                          <span className="text-[11px] font-semibold text-slate-500">{day.date}</span>
                        )}
                      </div>
                      <div className="space-y-2">
                        {day.slots.map((slot, index) => (
                          <div key={`${slot.place}-${index}`} className="flex items-start gap-3 rounded-xl bg-slate-50 px-3 py-2.5">
                            <span className="text-[10px] font-mono font-bold text-blue-700 shrink-0">
                              {slot.start_time}–{slot.end_time}
                            </span>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900">{slot.place}</p>
                              {slot.area && <p className="text-[10px] text-slate-400">{slot.area}</p>}
                              {slot.notes && <p className="text-[11px] text-slate-600 mt-0.5">{slot.notes}</p>}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {result.weather && (
                <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-sky-900 flex items-center gap-1.5 mb-2">
                    <CloudSun className="h-4 w-4 text-sky-600" />
                    Weather snapshot
                  </h3>
                  <p className="text-xs font-semibold text-sky-950">
                    {result.weather.location}
                    {result.weather.date ? ` · ${result.weather.date}` : ""}
                  </p>
                  <p className="text-[11px] text-sky-900/80 mt-1">
                    {result.weather.temperature_celsius != null
                      ? `${result.weather.temperature_celsius}°C`
                      : "Temperature unavailable"}
                    {" · "}
                    {result.weather.condition || "Condition unavailable"}
                    {result.weather.humidity != null ? ` · ${result.weather.humidity}% humidity` : ""}
                    {result.weather.wind_kph != null ? ` · ${result.weather.wind_kph} kph wind` : ""}
                  </p>
                </div>
              )}

              {result.transport && result.transport.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Train className="h-4 w-4 text-blue-600" />
                    Transport options
                  </h3>
                  {result.transport.map((option, index) => (
                    <div key={`${option.provider}-${index}`} className="rounded-2xl border border-slate-200 bg-white/90 p-4 shadow-sm">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900">
                          {option.mode.toUpperCase()} · {option.provider}
                        </p>
                        <span className="text-xs font-bold text-emerald-700">
                          {option.price != null
                            ? `${option.currency} ${option.price}`
                            : "Price unavailable"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-1">
                        {option.from} → {option.to} · {option.duration_minutes} min
                      </p>
                      {option.notes && (
                        <p className="text-[11px] text-slate-600 mt-2">{option.notes}</p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {(result.hotels?.length || result.rentals?.length) ? (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {result.hotels && result.hotels.length > 0 && (
                    <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm">
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
                        <Hotel className="h-4 w-4 text-blue-600" />
                        Hotels
                      </h3>
                      <div className="space-y-2">
                        {result.hotels.map((hotel, index) => (
                          <div key={`${hotel.name}-${index}`} className="rounded-xl bg-slate-50 p-3">
                            <p className="text-xs font-bold text-slate-900">{hotel.name}</p>
                            <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">{hotel.price_range}</p>
                            <p className="text-[11px] text-slate-600 mt-1">{hotel.description}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {result.rentals && result.rentals.length > 0 && (
                    <div className="rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm">
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-3">
                        <Train className="h-4 w-4 text-blue-600" />
                        Car rentals
                      </h3>
                      <div className="space-y-2">
                        {result.rentals.map((rental, index) => (
                          <div key={`${rental.company}-${index}`} className="rounded-xl bg-slate-50 p-3">
                            <p className="text-xs font-bold text-slate-900">
                              {rental.company} · {rental.vehicle_type}
                            </p>
                            <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">
                              {rental.price_per_day != null
                                ? `${rental.currency} ${rental.price_per_day}/day`
                                : "Price unavailable"}
                            </p>
                            <p className="text-[11px] text-slate-600 mt-1">{rental.notes}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : null}

              {/* Travel Tips Card */}
              {result.tips && result.tips.length > 0 && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5 mb-3">
                    <Lightbulb className="h-4 w-4 text-amber-600" />
                    <span>Curated Insider Tips</span>
                  </h4>
                  <ul className="space-y-1.5 text-xs text-amber-950 font-medium">
                    {result.tips.map((tip, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="text-amber-600 font-bold">•</span>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Sticky Bottom Action */}
              <div className="flex flex-wrap items-center justify-end gap-3 pt-4">
                <Button variant="secondary" onClick={handleStartOver} className="text-xs py-2.5 px-4">
                  Start over
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleRegenerate}
                  disabled={generating}
                  className="text-xs py-2.5 px-4 gap-2"
                >
                  <RefreshCw className="h-4 w-4" />
                  Regenerate
                </Button>
                <Button
                  variant="secondary"
                  onClick={handleSaveVersion}
                  disabled={savingVersion}
                  className="text-xs py-2.5 px-4 gap-2"
                >
                  <Bookmark className="h-4 w-4" />
                  Save version
                </Button>
                <Button
                  variant="primary"
                  onClick={handleCreateTrip}
                  disabled={creatingTrip}
                  className="text-xs py-2.5 px-6 gap-2"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Create trip & launch itinerary</span>
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <Toast toasts={toasts} onRemove={removeToast} />
    </main>
  );
}
