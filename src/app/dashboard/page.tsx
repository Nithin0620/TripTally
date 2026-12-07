"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/useToast";
import Toast from "@/components/ui/Toast";
import Button from "@/components/ui/Button";
import NeuInput from "@/components/ui/NeuInput";
import LoadingState from "@/components/ui/LoadingState";
import ErrorState from "@/components/ui/ErrorState";
import EmptyState from "@/components/ui/EmptyState";
import Modal from "@/components/ui/Modal";
import ConfirmModal from "@/components/ui/ConfirmModal";
import { tripsApi } from "@/lib/api";
import { Trip } from "@/types";
import { CURRENCIES } from "@/utils/currency";
import {
  Plus,
  Compass,
  Calendar,
  Trash2,
  Search,
  Sparkles,
  ArrowRight,
  Clock,
  MapPin,
  Plane,
  FolderOpen,
  LayoutTemplate,
} from "lucide-react";

export default function DashboardPage() {
  const [trips, setTrips] = useState<Trip[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterTab, setFilterTab] = useState<"all" | "upcoming" | "past">("all");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showDeleteTripModal, setShowDeleteTripModal] = useState(false);
  const [deletingTripId, setDeletingTripId] = useState<string | null>(null);
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toasts, showToast, removeToast } = useToast();

  useEffect(() => {
    if (!authLoading && !user) {
      router.push("/login");
    }
  }, [user, authLoading, router]);

  const loadTrips = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const response = await tripsApi.getTrips();

    if (response.error) {
      setLoadError(response.error);
      showToast(response.error, "error");
    } else if (response.data?.trips) {
      const rawTrips = (response.data.trips as any[]) || [];
      const normalized = rawTrips
        .filter(Boolean)
        .map((t: any) => (t.trips ? { ...t.trips, role: t.role } : t));
      setTrips(normalized);
    }

    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    if (user) {
      loadTrips();
    }
  }, [user, loadTrips]);

  const handleDeleteTrip = (e: React.MouseEvent, tripId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDeletingTripId(tripId);
    setShowDeleteTripModal(true);
  };

  const handleConfirmDeleteTrip = async () => {
    if (!deletingTripId) return;

    const response = await tripsApi.deleteTrip(deletingTripId);

    if (response.error) {
      showToast(response.error, "error");
    } else {
      showToast("Trip deleted successfully", "success");
      setTrips((prev) => prev.filter((t) => t.id !== deletingTripId));
    }

    setShowDeleteTripModal(false);
    setDeletingTripId(null);
  };

  const now = new Date();
  const upcomingTrips = trips.filter((t) => t && new Date(t.end_date || t.start_date) >= now);
  const pastTrips = trips.filter((t) => t && new Date(t.end_date || t.start_date) < now);

  const filteredTrips = trips.filter((t) => {
    if (!t) return false;
    const title = t.title || "";
    const description = t.description || "";
    const destination = t.destination || "";
    const query = (searchQuery || "").toLowerCase();

    const matchesSearch =
      title.toLowerCase().includes(query) ||
      description.toLowerCase().includes(query) ||
      destination.toLowerCase().includes(query);

    if (!matchesSearch) return false;

    if (filterTab === "upcoming") return new Date(t.end_date || t.start_date) >= now;
    if (filterTab === "past") return new Date(t.end_date || t.start_date) < now;
    return true;
  });

  return (
    <>
      <div className="min-h-screen pt-28 pb-20 px-[clamp(20px,5vw,64px)] max-w-7xl mx-auto">
        {/* Header Banner */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-8 border-b border-brand-ink/10 mb-8">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="h-2 w-2 rounded-full bg-brand-orange" />
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-orange">
                Workspace
              </span>
            </div>
            <h1 className="font-serif-display text-3xl sm:text-4xl font-normal text-brand-ink tracking-tight">
              {user ? `Welcome, ${user.name || user.email.split("@")[0]}` : "Your Dashboard"}
            </h1>
            <p className="text-sm sm:text-base text-brand-muted mt-1">
              Manage your upcoming adventures, group itineraries, and shared travel expenses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            <Button
              variant="secondary"
              href="/templates"
              className="gap-2 text-xs font-semibold py-2.5 px-4"
            >
              <LayoutTemplate className="h-4 w-4 text-brand-muted" />
              <span>Templates</span>
            </Button>
            <Button
              variant="secondary"
              href="/ai-planner"
              className="gap-2 text-xs font-semibold py-2.5 px-4"
            >
              <Sparkles className="h-4 w-4 text-brand-orange" />
              <span>AI Trip Wizard</span>
            </Button>
            <Button
              variant="primary"
              onClick={() => setShowCreateModal(true)}
              className="gap-2 text-xs font-semibold py-2.5 px-4"
            >
              <Plus className="h-4 w-4" />
              <span>Create Trip</span>
            </Button>
          </div>
        </div>

        {/* Workspace Quick Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
          <div className="rounded-2xl border border-brand-ink/10 bg-white/90 p-5 backdrop-blur-sm shadow-neu-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                Total Trips
              </p>
              <p className="text-2xl font-bold text-brand-ink mt-1">{trips.length}</p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-brand-bg-mid text-brand-ink flex items-center justify-center border border-brand-ink/8">
              <Compass className="h-5 w-5 text-brand-orange" />
            </div>
          </div>

          <div className="rounded-2xl border border-brand-ink/10 bg-white/90 p-5 backdrop-blur-sm shadow-neu-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                Upcoming Departures
              </p>
              <p className="text-2xl font-bold text-brand-ink mt-1">{upcomingTrips.length}</p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-amber-50 text-brand-orange flex items-center justify-center border border-amber-200/60">
              <Plane className="h-5 w-5" />
            </div>
          </div>

          <div className="rounded-2xl border border-brand-ink/10 bg-white/90 p-5 backdrop-blur-sm shadow-neu-sm flex items-center justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                Completed Journeys
              </p>
              <p className="text-2xl font-bold text-brand-ink mt-1">{pastTrips.length}</p>
            </div>
            <div className="h-11 w-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-200/60">
              <FolderOpen className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-1 bg-white/65 p-1 rounded-xl border border-brand-ink/10 backdrop-blur-sm overflow-x-auto">
            {(["all", "upcoming", "past"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setFilterTab(tab)}
                className={`px-4 py-1.5 text-xs font-semibold rounded-lg capitalize whitespace-nowrap transition-all ${
                  filterTab === tab
                    ? "bg-brand-ink text-white shadow-neu-sm"
                    : "text-brand-muted hover:text-brand-ink"
                }`}
              >
                {tab === "all"
                  ? `All Trips (${trips.length})`
                  : tab === "upcoming"
                  ? `Upcoming (${upcomingTrips.length})`
                  : `Past (${pastTrips.length})`}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-brand-light" />
            <input
              type="text"
              placeholder="Search trips or destinations..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-brand-ink/15 bg-white/95 pl-10 pr-3 py-2 text-xs font-medium text-brand-ink placeholder:text-brand-light focus:outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 transition"
            />
          </div>
        </div>

        {/* Main Content Area */}
        {loading ? (
          <LoadingState variant="cards" count={3} text="Loading your trips..." />
        ) : loadError ? (
          <ErrorState
            title="Could not load your trips"
            message={loadError}
            onRetry={loadTrips}
          />
        ) : filteredTrips.length === 0 ? (
          <EmptyState
            title={searchQuery ? "No matching trips found" : "No trips created yet"}
            description={
              searchQuery
                ? `No trips match "${searchQuery}". Try a different search term or clear the filter.`
                : "Start by creating your first trip manually, picking a template, or generating an itinerary with AI."
            }
            actionLabel="+ Create New Trip"
            onAction={() => setShowCreateModal(true)}
            secondaryActionLabel="Generate with AI"
            secondaryActionHref="/ai-planner"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <AnimatePresence>
              {filteredTrips.map((trip) => {
                const startDate = new Date(trip.start_date);
                const endDate = new Date(trip.end_date);
                const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;

                return (
                  <motion.div
                    key={trip.id}
                    layout
                    initial={{ opacity: 0, y: 15 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ duration: 0.25 }}
                    className="group flex flex-col justify-between rounded-2xl border border-brand-ink/10 bg-white/95 shadow-neu hover:shadow-card-hover hover:-translate-y-1 transition-all duration-300 overflow-hidden"
                  >
                    <div>
                      {/* Image Header */}
                      <Link
                        href={`/trips/${trip.id}`}
                        className="block relative h-44 overflow-hidden bg-brand-bg-mid"
                      >
                        <img
                          src={
                            trip.cover_image ||
                            "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&q=80"
                          }
                          alt={trip.title}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />

                        {/* Duration Pill */}
                        <div className="absolute top-3 left-3 bg-white/85 backdrop-blur-md px-2.5 py-1 rounded-lg text-[11px] font-semibold text-brand-ink flex items-center gap-1.5 shadow-sm">
                          <Clock className="h-3 w-3 text-brand-orange" />
                          <span>{diffDays > 0 ? `${diffDays} Days` : "1 Day"}</span>
                        </div>

                        {/* Currency / Budget Chip */}
                        {trip.budget_limit && (
                          <div className="absolute top-3 right-3 bg-brand-ink/85 backdrop-blur-md px-2.5 py-1 rounded-lg text-[11px] font-semibold text-white flex items-center gap-1 shadow-sm">
                            <span>
                              {trip.currency || "$"} {trip.budget_limit.toLocaleString()}
                            </span>
                          </div>
                        )}

                        <div className="absolute bottom-3 left-3.5 right-3.5 text-white">
                          <h3 className="font-serif-display text-xl font-normal leading-snug line-clamp-1 drop-shadow-sm">
                            {trip.title}
                          </h3>
                        </div>
                      </Link>

                      {/* Content Details */}
                      <div className="p-5">
                        <p className="text-xs text-brand-muted line-clamp-2 min-h-[32px] mb-4">
                          {trip.description || "No specific itinerary notes provided yet."}
                        </p>

                        <div className="space-y-2 border-t border-brand-ink/8 pt-3 text-xs font-medium text-brand-muted">
                          {trip.destination && (
                            <div className="flex items-center justify-between gap-3">
                              <span className="flex items-center gap-1.5 text-brand-light">
                                <MapPin className="h-3.5 w-3.5" />
                                <span>Destination</span>
                              </span>
                              <span className="font-semibold text-brand-ink truncate">
                                {trip.destination}
                              </span>
                            </div>
                          )}
                          <div className="flex items-center justify-between">
                            <span className="flex items-center gap-1.5 text-brand-light">
                              <Calendar className="h-3.5 w-3.5" />
                              <span>Timeline</span>
                            </span>
                            <span className="font-semibold text-brand-ink">
                              {startDate.toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                              })}{" "}
                              →{" "}
                              {endDate.toLocaleDateString(undefined, {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Card Actions */}
                    <div className="p-5 pt-0 flex items-center gap-2">
                      <Link
                        href={`/trips/${trip.id}`}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-ink text-white px-4 py-2.5 text-xs font-semibold hover:bg-brand-orange transition-colors shadow-neu-sm"
                      >
                        <span>Open Trip</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                      <button
                        type="button"
                        onClick={(e) => handleDeleteTrip(e, trip.id)}
                        className="p-2.5 text-brand-light hover:text-brand-heart hover:bg-rose-50 rounded-xl border border-transparent hover:border-rose-100 transition-colors"
                        title="Delete Trip"
                        aria-label={`Delete ${trip.title}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Create Trip Modal via shared Modal shell */}
      <CreateTripModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={(newTrip) => {
          setTrips((prev) => [newTrip, ...prev]);
          setShowCreateModal(false);
          showToast("Trip created successfully!", "success");
        }}
        showToast={showToast}
      />

      {/* Delete Trip Confirmation Modal */}
      <ConfirmModal
        isOpen={showDeleteTripModal}
        onClose={() => {
          setShowDeleteTripModal(false);
          setDeletingTripId(null);
        }}
        title="Delete Trip"
        message="Are you sure you want to delete this trip? This cannot be undone."
        confirmLabel="Delete Trip"
        variant="destructive"
        onConfirm={handleConfirmDeleteTrip}
      />

      <Toast toasts={toasts} onRemove={removeToast} />
    </>
  );
}

function CreateTripModal({
  isOpen,
  onClose,
  onSuccess,
  showToast,
}: {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (trip: Trip) => void;
  showToast: (message: string, type: "success" | "error" | "info") => void;
}) {
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [budgetLimit, setBudgetLimit] = useState("");
  const [currency, setCurrency] = useState("USD");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!destination.trim()) {
      showToast("Please enter a destination", "error");
      return;
    }
    if (!startDate || !endDate) {
      showToast("Please choose start and end dates", "error");
      return;
    }
    if (new Date(startDate).getTime() > new Date(endDate).getTime()) {
      showToast("End date must be on or after the start date", "error");
      return;
    }

    setLoading(true);

    const response = await tripsApi.createTrip({
      title: title.trim(),
      destination: destination.trim(),
      description: description.trim(),
      start_date: startDate,
      end_date: endDate,
      currency,
      budget_limit: budgetLimit ? parseFloat(budgetLimit) : undefined,
    });

    setLoading(false);

    if (response.error) {
      showToast(response.error, "error");
    } else if (response.data?.trip) {
      onSuccess(response.data.trip);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Create New Trip"
      subtitle="Define your destination, dates, and shared budget."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <NeuInput
          label="Trip Title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
          disabled={loading}
          placeholder="e.g., Swiss Alps Adventure 2026"
        />

        <NeuInput
          label="Destination"
          type="text"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          required
          disabled={loading}
          placeholder="e.g., Zermatt, Switzerland"
        />

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-muted">
            Trip Description &amp; Notes
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={loading}
            rows={3}
            className="w-full rounded-xl border border-brand-ink/15 bg-white px-3.5 py-2.5 text-sm font-medium text-brand-ink placeholder:text-brand-light focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 outline-none transition"
            placeholder="e.g., Hiking Matterhorn, visiting Zermatt, and group dinners."
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <NeuInput
            label="Start Date"
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
            disabled={loading}
          />
          <NeuInput
            label="End Date"
            type="date"
            value={endDate}
            min={startDate}
            onChange={(e) => setEndDate(e.target.value)}
            required
            disabled={loading}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Base Currency
            </label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              disabled={loading}
              className="w-full rounded-xl border border-brand-ink/15 bg-white px-3.5 py-2.5 text-sm font-medium text-brand-ink focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 outline-none transition cursor-pointer"
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.symbol} {c.name} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <NeuInput
            label="Budget Limit (Optional)"
            type="number"
            step="any"
            value={budgetLimit}
            onChange={(e) => setBudgetLimit(e.target.value)}
            disabled={loading}
            placeholder="e.g. 2500"
          />
        </div>

        <div className="flex items-center justify-end gap-3 pt-4 border-t border-brand-ink/8">
          <Button type="button" variant="ghost" onClick={onClose} className="text-xs">
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={loading || !title.trim() || !destination.trim()}
            className="px-6 text-xs font-semibold"
          >
            {loading ? "Creating..." : "Create Trip"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
