"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/useToast";
import Toast from "@/components/ui/Toast";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";
import EditTripModal from "@/components/trips/EditTripModal";
import AddExpenseModal from "@/components/expenses/AddExpenseModal";
import ExpenseSearchFilter from "@/components/expenses/ExpenseSearchFilter";
import ExpenseCard from "@/components/expenses/ExpenseCard";
import ExpenseAnalytics from "@/components/expenses/ExpenseAnalytics";
import RecordPaymentModal from "@/components/expenses/RecordPaymentModal";
import DayByDayItinerary from "@/components/trips/DayByDayItinerary";
import TripActivityMap from "@/components/trips/TripActivityMap";
import EditActivityModal from "@/components/trips/EditActivityModal";
import AddActivityModal from "@/components/trips/AddActivityModal";
import TripChatDrawer from "@/components/trips/TripChatDrawer";
import TripAIAssistantDrawer from "@/components/trips/TripAIAssistantDrawer";
import InviteLinkModal from "@/components/trips/InviteLinkModal";
import CreateTemplateModal from "@/components/templates/CreateTemplateModal";
import ActivityReorderList from "@/components/trips/ActivityReorderList";
import MembersPanel from "@/components/trips/MembersPanel";
import ConfirmModal from "@/components/ui/ConfirmModal";
import TripActivityFeed from "@/components/trips/TripActivityFeed";
import RealtimePresence from "@/components/trips/RealtimePresence";
import ReviewsSection from "@/components/ratings/ReviewsSection";
import { useRealtimeTrip } from "@/hooks/useRealtimeTrip";
import {
  tripsApi,
  activitiesApi,
  expensesApi,
  settlementApi,
  type TripAISuggestion,
} from "@/lib/api";
import { Trip, Activity, Expense, Settlement, TripRole, TemplateItineraryItem } from "@/types";
import { convertAmount, DEFAULT_CURRENCY, formatAmount } from "@/utils/currency";
import {
  exportExpensesCSV,
  exportItineraryCSV,
  exportItineraryICS,
  exportTripSummaryHTML,
  exportTripSummaryPDF,
} from "@/utils/export";
import { buildActivityNotes, parseActivityNotes } from "@/utils/activity";
import Link from "next/link";
import {
  Calendar,
  Compass,
  CreditCard,
  MapPin,
  Clock,
  Plus,
  ArrowLeft,
  Share2,
  FileDown,
  Edit3,
  Trash2,
  CheckCircle2,
  Layers,
  Map,
  Users,
  DollarSign,
  BarChart3,
  ListFilter,
  ChevronDown,
  FileText,
  MessageCircle,
  Sparkles,
  UserPlus,
  BookmarkPlus
} from "lucide-react";

type ActivityView = "timeline" | "list" | "reorder";

const MS_PER_DAY = 86_400_000;

function inclusiveDayCount(start?: string | null, end?: string | null): number | undefined {
  if (!start || !end) return undefined;
  const startMs = new Date(`${String(start).split("T")[0]}T00:00:00`).getTime();
  const endMs = new Date(`${String(end).split("T")[0]}T00:00:00`).getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return undefined;
  const days = Math.round((endMs - startMs) / MS_PER_DAY) + 1;
  return days > 0 ? days : undefined;
}

function buildBlueprintItinerary(
  activities: Activity[],
  startDate?: string | null
): TemplateItineraryItem[] {
  const startKey = startDate ? String(startDate).split("T")[0] : null;
  const startMs = startKey ? new Date(`${startKey}T00:00:00`).getTime() : NaN;

  const dateKeys = Array.from(
    new Set(activities.map((activity) => activity.activity_date.split("T")[0]))
  ).sort();

  const dateToDay: Record<string, number> = {};
  dateKeys.forEach((key, index) => {
    if (Number.isFinite(startMs)) {
      const dateMs = new Date(`${key}T00:00:00`).getTime();
      dateToDay[key] = Math.max(1, Math.floor((dateMs - startMs) / MS_PER_DAY) + 1);
    } else {
      dateToDay[key] = index + 1;
    }
  });

  return [...activities]
    .sort((a, b) => {
      const byDate = a.activity_date.localeCompare(b.activity_date);
      if (byDate !== 0) return byDate;
      return (a.order_index ?? 0) - (b.order_index ?? 0);
    })
    .map((activity) => {
      const parsed = parseActivityNotes(activity.notes);
      return {
        day: dateToDay[activity.activity_date.split("T")[0]] ?? 1,
        title: activity.title,
        ...(activity.location ? { location: activity.location } : {}),
        ...(parsed.category ? { category: parsed.category } : {}),
        ...(parsed.description ? { notes: parsed.description } : {}),
      };
    });
}

export default function TripDetailsPage() {
  const params = useParams();
  const tripId = params?.tripId as string;
  const [trip, setTrip] = useState<Trip | null>(null);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [settlementPayments, setSettlementPayments] = useState<any[]>([]);
  const [members, setMembers] = useState<any[]>([]);
  const [showRecordPayment, setShowRecordPayment] = useState(false);
  const [selectedSettlementForPayment, setSelectedSettlementForPayment] = useState<Settlement | null>(null);
  const [expenseSubTab, setExpenseSubTab] = useState<"list" | "analytics">("list");
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"activities" | "expenses" | "settlement" | "map" | "people">("activities");
  const [activityView, setActivityView] = useState<ActivityView>("timeline");
  const [showAddActivity, setShowAddActivity] = useState(false);
  const [defaultActivityDate, setDefaultActivityDate] = useState<string | undefined>(undefined);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showAIAssistant, setShowAIAssistant] = useState(false);
  const [aiInitialQuestion, setAiInitialQuestion] = useState<string | undefined>(undefined);
  const [aiActivitySuggestion, setAiActivitySuggestion] = useState<
    { title?: string; location?: string; notes?: string; date?: string; category?: string } | undefined
  >(undefined);
  const [showInviteLink, setShowInviteLink] = useState(false);
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [showDeletePaymentModal, setShowDeletePaymentModal] = useState(false);
  const [deletingPaymentId, setDeletingPaymentId] = useState<string | null>(null);
  const [showDeleteActivityModal, setShowDeleteActivityModal] = useState(false);
  const [deletingActivityId, setDeletingActivityId] = useState<string | null>(null);
  const [showDeleteExpenseModal, setShowDeleteExpenseModal] = useState(false);
  const [deletingExpenseId, setDeletingExpenseId] = useState<string | null>(null);
  const [showEditTrip, setShowEditTrip] = useState(false);
  const [showCreateTemplate, setShowCreateTemplate] = useState(false);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [filteredExpenses, setFilteredExpenses] = useState<Expense[]>([]);

  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const { toasts, showToast, removeToast } = useToast();

  const loadTripData = async () => {
    const response = await tripsApi.getTripById(tripId);
    if (response.error) {
      showToast(response.error, "error");
      router.push("/dashboard");
    } else if (response.data) {
      setTrip(response.data.trip);
      setMembers(response.data.members || []);
      setActivities(response.data.activities || []);
      setExpenses(response.data.expenses || []);
      setFilteredExpenses(response.data.expenses || []);
    }
    setLoading(false);
  };

  const handleActivityChange = useCallback(() => {
    loadTripData();
  }, [tripId]);

  const handleExpenseChange = useCallback(() => {
    loadTripData();
  }, [tripId]);

  const { onlineMembers, isConnected } = useRealtimeTrip({
    tripId,
    userId: user?.id,
    userName: user?.name || user?.email,
    onActivityChange: handleActivityChange,
    onExpenseChange: handleExpenseChange,
  });

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      router.push("/login");
      return;
    }
    if (tripId) {
      setLoading(true);
      loadTripData();
    }
  }, [tripId, user, authLoading]);

  const loadSettlement = async () => {
    const response = await settlementApi.getSettlement(tripId);
    if (response.data) {
      setSettlements(response.data.settlements || []);
      setSettlementPayments(response.data.payments || []);
    }
  };

  const handleOpenPaymentModal = (settlement?: Settlement) => {
    setSelectedSettlementForPayment(settlement || null);
    setShowRecordPayment(true);
  };

  const handleDeletePayment = (paymentId: string) => {
    setDeletingPaymentId(paymentId);
    setShowDeletePaymentModal(true);
  };

  const handleConfirmDeletePayment = async () => {
    if (!deletingPaymentId) return;

    const res = await settlementApi.deletePayment(tripId, deletingPaymentId);
    if (res.error) {
      showToast(res.error, "error");
    } else {
      showToast("Payment record removed", "success");
      loadSettlement();
    }

    setShowDeletePaymentModal(false);
    setDeletingPaymentId(null);
  };

  const handleSendReminders = async () => {
    const res = await settlementApi.sendReminders(tripId);
    if (res.error) {
      showToast(res.error, "error");
    } else {
      showToast(
        res.data?.count
          ? `Reminders sent to ${res.data.count} member${res.data.count === 1 ? "" : "s"}`
          : "No outstanding balances to remind",
        res.data?.count ? "success" : "info"
      );
    }
  };

  const handleDeleteActivity = (activityId: string) => {
    setDeletingActivityId(activityId);
    setShowDeleteActivityModal(true);
  };

  const handleConfirmDeleteActivity = async () => {
    if (!deletingActivityId) return;

    const response = await activitiesApi.deleteActivity(deletingActivityId, tripId);
    if (response.error) {
      showToast(response.error, "error");
    } else {
      setActivities(activities.filter((a) => a.id !== deletingActivityId));
      showToast("Activity deleted", "success");
    }

    setShowDeleteActivityModal(false);
    setDeletingActivityId(null);
  };

  const handleToggleActivityComplete = async (activity: Activity) => {
    const parsed = parseActivityNotes(activity.notes);
    const isCompleted = parsed.completed;
    const newNotes = buildActivityNotes({
      timeSlot: parsed.timeSlot,
      category: parsed.category,
      notes: parsed.description,
      completed: !isCompleted,
    }) || "";

    // Optimistic update
    setActivities((prev) =>
      prev.map((a) => (a.id === activity.id ? { ...a, notes: newNotes } : a))
    );

    const res = await activitiesApi.updateActivity({
      id: activity.id,
      trip_id: tripId,
      notes: newNotes,
    });

    if (res.error) {
      showToast("Failed to update activity status", "error");
      loadTripData();
    } else {
      showToast(isCompleted ? "Marked activity as pending" : "Activity completed! 🎉", "success");
    }
  };

  const handleDeleteExpense = (expenseId: string) => {
    setDeletingExpenseId(expenseId);
    setShowDeleteExpenseModal(true);
  };

  const handleConfirmDeleteExpense = async () => {
    if (!deletingExpenseId) return;

    const response = await expensesApi.deleteExpense(deletingExpenseId, tripId);
    if (response.error) {
      showToast(response.error, "error");
    } else {
      setExpenses(expenses.filter((e) => e.id !== deletingExpenseId));
      showToast("Expense deleted", "success");
    }

    setShowDeleteExpenseModal(false);
    setDeletingExpenseId(null);
  };

  const handleReorderActivities = (reordered: Activity[]) => {
    setActivities(reordered);
  };

  const currency = trip?.currency || DEFAULT_CURRENCY;
  const exportMenuItemClass =
    "flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-brand-ink transition-colors hover:bg-brand-bg-soft hover:text-brand-orange";

  if (loading) {
    return (
      <div className="min-h-screen pt-28 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-6">
        <Skeleton className="h-64 w-full rounded-3xl" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-24 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (!trip) return null;

  const totalExpenses = expenses.reduce(
    (sum, e) => sum + convertAmount(e.amount, e.currency, e.exchange_rate, currency),
    0
  );
  const budgetUsed = trip.budget_limit
    ? ((totalExpenses / trip.budget_limit) * 100).toFixed(0)
    : null;

  const currentUserRole = (members.find((member) => member.user_id === user?.id)?.role ||
    (trip?.created_by === user?.id ? "owner" : null)) as TripRole | null;
  const canManageTrip = currentUserRole === "owner";
  const canEditTrip = currentUserRole === "owner" || currentUserRole === "editor";

  const blueprintItinerary = buildBlueprintItinerary(activities, trip.start_date);
  const blueprintDays = inclusiveDayCount(trip.start_date, trip.end_date);

  const tabs = [
    { key: "activities" as const, label: "Itinerary Timeline", icon: Calendar },
    { key: "expenses" as const, label: "Expenses & Splits", icon: CreditCard },
    { key: "settlement" as const, label: "Debt Settlement", icon: DollarSign },
    { key: "map" as const, label: "Interactive Map", icon: Map },
    { key: "people" as const, label: "People & Activity", icon: Users },
  ];

  const openAIAssistant = (question?: string) => {
    setAiInitialQuestion(question);
    setShowAIAssistant(true);
  };

  const handleAddAISuggestion = (suggestion: TripAISuggestion) => {
    const category =
      suggestion.type === "food"
        ? "Food & Dining"
        : suggestion.type === "transport"
          ? "Transport"
          : "Sightseeing";
    const notes = [
      suggestion.detail,
      suggestion.estimatedCost ? `Estimated cost: ${suggestion.estimatedCost}.` : "",
    ]
      .filter(Boolean)
      .join(" ");

    setAiActivitySuggestion({
      title: suggestion.title,
      location: suggestion.placeName || "",
      notes,
      category,
    });
    setDefaultActivityDate(undefined);
    setShowAIAssistant(false);
    setShowAddActivity(true);
  };

  return (
    <>
      <div className="min-h-screen pt-24 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        
        {/* Navigation Breadcrumb */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-muted transition-colors hover:text-brand-ink"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Expeditions</span>
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <RealtimePresence
              onlineMembers={onlineMembers}
              isConnected={isConnected}
              currentUserId={user?.id}
            />
            <Button
              variant="secondary"
              onClick={() => openAIAssistant()}
              className="gap-1.5 px-3 py-2 text-xs"
            >
              <Sparkles className="h-3.5 w-3.5 text-brand-orange" />
              <span>Ask AI</span>
            </Button>
            <Button
              variant="secondary"
              onClick={() => setShowChat(true)}
              className="gap-1.5 px-3 py-2 text-xs"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Chat</span>
            </Button>
            {canManageTrip && (
              <Button
                variant="secondary"
                onClick={() => setShowInviteLink(true)}
                className="gap-1.5 px-3 py-2 text-xs"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Invite</span>
              </Button>
            )}
            {canEditTrip && (
              <span
                title={
                  activities.length === 0
                    ? "Add activities to this trip before saving it as a blueprint"
                    : "Save this trip as a reusable blueprint"
                }
                className="inline-flex"
              >
                <Button
                  variant="secondary"
                  onClick={() => setShowCreateTemplate(true)}
                  className="gap-1.5 px-3 py-2 text-xs"
                  disabled={activities.length === 0}
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                  <span>Save as Blueprint</span>
                </Button>
              </span>
            )}
          </div>
        </div>

        {/* Hero Banner Card */}
        <div className="relative h-64 sm:h-72 w-full rounded-3xl border border-brand-ink/10 shadow-warm-bar mb-8 bg-brand-ink">
          {/* Image wrapper: overflow-hidden clips the image to rounded corners without clipping banner content */}
          <div className="absolute inset-0 overflow-hidden rounded-3xl">
            <img
              src={
                trip.cover_image ||
                "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=1600&q=80"
              }
              alt={trip.title}
              className="h-full w-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
          </div>

          {/* Banner Details */}
          <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-brand-star mb-1.5">
                <Calendar className="h-3.5 w-3.5" />
                <span>
                  {new Date(trip.start_date).toLocaleDateString(undefined, { month: "short", day: "numeric" })} →{" "}
                  {new Date(trip.end_date).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })}
                </span>
              </div>
              <h1 className="font-serif-display text-2xl sm:text-4xl font-normal text-white tracking-tight drop-shadow-sm">
                {trip.title}
              </h1>
              {trip.description && (
                <p className="text-xs sm:text-sm text-white/80 line-clamp-1 max-w-xl mt-1">
                  {trip.description}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="relative">
                <Button
                  variant="secondary"
                  onClick={() => setShowExportMenu((open) => !open)}
                  className="text-xs py-2 px-3 bg-white/90 backdrop-blur-md gap-1.5"
                >
                  <FileDown className="h-3.5 w-3.5" />
                  <span>Export</span>
                  <ChevronDown className={`h-3 w-3 transition-transform ${showExportMenu ? "rotate-180" : ""}`} />
                </Button>

                {showExportMenu && (
                  <>
                    <button
                      type="button"
                      aria-label="Close export menu"
                      className="fixed inset-0 z-10 cursor-default"
                      onClick={() => setShowExportMenu(false)}
                    />
                    <div className="absolute right-0 top-full z-20 mt-2 w-60 rounded-2xl border border-brand-ink/10 bg-white p-1.5 shadow-warm-bar">
                      <button
                        type="button"
                        className={exportMenuItemClass}
                        onClick={() => {
                          setShowExportMenu(false);
                          if (!exportTripSummaryPDF(trip, activities, expenses, settlements)) {
                            showToast("Popup blocked — downloaded a printable HTML report instead", "info");
                          }
                        }}
                      >
                        <FileText className="h-3.5 w-3.5 text-brand-orange" />
                        <span>Print / Save as PDF</span>
                      </button>
                      <button
                        type="button"
                        className={exportMenuItemClass}
                        onClick={() => {
                          setShowExportMenu(false);
                          exportItineraryICS(trip, activities);
                          showToast("Calendar file downloaded", "success");
                        }}
                      >
                        <Calendar className="h-3.5 w-3.5 text-brand-orange" />
                        <span>Calendar (.ics)</span>
                      </button>
                      <button
                        type="button"
                        className={exportMenuItemClass}
                        onClick={() => {
                          setShowExportMenu(false);
                          exportItineraryCSV(trip, activities);
                          showToast("Itinerary CSV downloaded", "success");
                        }}
                      >
                        <FileDown className="h-3.5 w-3.5 text-brand-orange" />
                        <span>Itinerary CSV</span>
                      </button>
                      <button
                        type="button"
                        className={exportMenuItemClass}
                        onClick={() => {
                          setShowExportMenu(false);
                          exportTripSummaryHTML(trip, activities, expenses, settlements);
                          showToast("HTML report downloaded", "success");
                        }}
                      >
                        <FileText className="h-3.5 w-3.5 text-brand-muted" />
                        <span>Full HTML report</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
              {canManageTrip && (
                <Button
                  variant="secondary"
                  onClick={() => setShowEditTrip(true)}
                  className="text-xs py-2 px-3 bg-white/90 backdrop-blur-md gap-1.5"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                  <span>Settings</span>
                </Button>
              )}
            </div>
          </div>
        </div>

        {/* Metrics Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
          <div className="rounded-2xl border border-brand-ink/10 bg-white/90 p-4 shadow-neu-sm backdrop-blur-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-muted block">Scheduled Stops</span>
            <span className="text-2xl font-bold text-brand-ink mt-1 block">{activities.length}</span>
          </div>

          <div className="rounded-2xl border border-brand-ink/10 bg-white/90 p-4 shadow-neu-sm backdrop-blur-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-muted block">Total Spent</span>
            <span className="text-2xl font-bold text-brand-ink mt-1 block">
              {formatAmount(totalExpenses, currency)}
            </span>
          </div>

          <div className="rounded-2xl border border-brand-ink/10 bg-white/90 p-4 shadow-neu-sm backdrop-blur-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-muted block">Pending Debts</span>
            <span className="text-2xl font-bold text-brand-ink mt-1 block">{settlements.length}</span>
          </div>

          <div className="rounded-2xl border border-brand-ink/10 bg-white/90 p-4 shadow-neu-sm backdrop-blur-sm">
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-muted block">Budget Usage</span>
            <div className="mt-1">
              <span className="text-sm font-bold text-brand-ink">
                {trip.budget_limit ? `${budgetUsed}%` : "No limit set"}
              </span>
              {trip.budget_limit && (
                <div className="w-full bg-brand-bg-mid rounded-full h-1.5 mt-1.5 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      parseInt(budgetUsed || "0") > 100
                        ? "bg-brand-heart"
                        : parseInt(budgetUsed || "0") > 80
                        ? "bg-brand-star"
                        : "bg-brand-orange"
                    }`}
                    style={{ width: `${Math.min(parseInt(budgetUsed || "0"), 100)}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tab Navigation Pill Bar */}
        <div className="flex items-center gap-1.5 bg-white/70 p-1.5 rounded-2xl border border-brand-ink/10 backdrop-blur-sm mb-8 overflow-x-auto w-full sm:w-fit">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                onClick={() => {
                  setActiveTab(tab.key);
                  if (tab.key === "settlement") loadSettlement();
                }}
                className={`flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold whitespace-nowrap transition-all ${
                  isActive
                    ? "bg-brand-ink text-white shadow-neu-sm"
                    : "text-brand-muted hover:text-brand-ink hover:bg-white/70"
                }`}
              >
                <Icon className={`h-3.5 w-3.5 ${isActive ? "text-brand-orange" : "text-brand-light"}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Content Panels */}
        <AnimatePresence mode="wait">
          {/* TAB 1: ACTIVITIES */}
          {activeTab === "activities" && (
            <motion.div
              key="activities"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-brand-orange/25 bg-gradient-to-r from-brand-bg-soft to-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-bg-mid text-brand-orange">
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-brand-ink">Suggest improvements with AI</p>
                    <p className="mt-0.5 text-xs text-brand-muted">
                      Review this itinerary, spot gaps, and find ideas grounded in your trip.
                    </p>
                  </div>
                </div>
                <Button
                  variant="secondary"
                  onClick={() =>
                    openAIAssistant(
                      `Review the itinerary for ${trip.title || trip.destination || "this trip"} and suggest concrete improvements`
                    )
                  }
                  className="shrink-0 gap-1.5 px-3 py-2 text-xs"
                >
                  <Sparkles className="h-3.5 w-3.5 text-brand-orange" />
                  <span>Suggest improvements</span>
                </Button>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-serif-display text-2xl font-normal text-brand-ink">Timeline & Daily Schedule</h2>
                  <p className="mt-0.5 text-xs text-brand-muted">Organize stops, activities, and timings.</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {activities.length > 0 && (
                    <div className="flex items-center rounded-xl border border-brand-ink/10 bg-brand-bg-soft/70 p-1 text-xs font-semibold">
                      {(canEditTrip
                        ? (["timeline", "list", "reorder"] as ActivityView[])
                        : (["timeline", "list"] as ActivityView[])
                      ).map((v) => (
                        <button
                          key={v}
                          onClick={() => setActivityView(v)}
                          className={`rounded-lg px-3 py-1 capitalize transition ${
                            activityView === v
                              ? "bg-white text-brand-ink shadow-neu-sm"
                              : "text-brand-muted hover:text-brand-ink"
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  )}

                  {canEditTrip && (
                    <Button
                      variant="primary"
                      onClick={() => {
                        setDefaultActivityDate(undefined);
                        setShowAddActivity(true);
                      }}
                      className="text-xs py-2 px-4 gap-1.5"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Activity</span>
                    </Button>
                  )}
                </div>
              </div>

              {activities.length === 0 ? (
                <EmptyState
                  title="No activities planned yet"
                  description="Add your first sightseeing spot, flight, hotel check-in, or meal to begin building your itinerary."
                  actionLabel={canEditTrip ? "+ Add First Activity" : undefined}
                  onAction={
                    canEditTrip
                      ? () => {
                          setDefaultActivityDate(undefined);
                          setShowAddActivity(true);
                        }
                      : undefined
                  }
                />
              ) : activityView === "reorder" && canEditTrip ? (
                <ActivityReorderList
                  tripId={tripId}
                  activities={activities}
                  onReorder={handleReorderActivities}
                  onEdit={(act) => setEditingActivity(act)}
                  onDelete={handleDeleteActivity}
                  showToast={showToast}
                />
              ) : (
                <DayByDayItinerary
                  activities={activities}
                  onEdit={
                    canEditTrip ? (act) => setEditingActivity(act) : undefined
                  }
                  onDelete={canEditTrip ? handleDeleteActivity : undefined}
                  startDate={trip.start_date}
                  endDate={trip.end_date}
                  onAddActivity={
                    canEditTrip
                      ? (date) => {
                          setDefaultActivityDate(date);
                          setShowAddActivity(true);
                        }
                      : undefined
                  }
                  onToggleComplete={canEditTrip ? handleToggleActivityComplete : undefined}
                />
              )}
            </motion.div>
          )}

          {/* TAB 2: EXPENSES */}
          {activeTab === "expenses" && (
            <motion.div
              key="expenses"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-serif-display text-2xl font-normal text-brand-ink">Group Expenses & Bills</h2>
                  <p className="mt-0.5 text-xs text-brand-muted">Track who paid what and split amounts seamlessly.</p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="secondary"
                    onClick={() => exportExpensesCSV(expenses, trip.title, currency)}
                    className="text-xs py-2 px-3 gap-1.5"
                  >
                    <FileDown className="h-3.5 w-3.5" />
                    <span>CSV</span>
                  </Button>
                  {canEditTrip && (
                    <Button
                      variant="primary"
                      onClick={() => setShowAddExpense(true)}
                      className="text-xs py-2 px-4 gap-1.5"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Add Expense</span>
                    </Button>
                  )}
                </div>
              </div>

              {/* Sub-tab view toggle: List vs Visual Analytics */}
              <div className="mb-5 inline-flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full border border-brand-ink/10 bg-white/70 p-1 shadow-neu-inset-sm backdrop-blur">
                <button
                  type="button"
                  onClick={() => setExpenseSubTab("list")}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    expenseSubTab === "list"
                      ? "bg-brand-ink text-white shadow-neu-sm"
                      : "text-brand-muted hover:bg-brand-bg-soft hover:text-brand-ink"
                  }`}
                >
                  <ListFilter className="h-3.5 w-3.5" />
                  <span>Expense List ({expenses.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setExpenseSubTab("analytics")}
                  className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                    expenseSubTab === "analytics"
                      ? "bg-brand-ink text-white shadow-neu-sm"
                      : "text-brand-muted hover:bg-brand-bg-soft hover:text-brand-ink"
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>Visual Analytics & Charts</span>
                </button>
              </div>

              {expenseSubTab === "analytics" ? (
                <ExpenseAnalytics
                  expenses={expenses}
                  budgetLimit={trip.budget_limit}
                  currency={currency}
                />
              ) : expenses.length === 0 ? (
                <EmptyState
                  title="No expenses logged yet"
                  description="Keep group finances clear and fair. Add your first restaurant bill, rental car, or hotel cost."
                  actionLabel={canEditTrip ? "+ Add First Expense" : undefined}
                  onAction={canEditTrip ? () => setShowAddExpense(true) : undefined}
                />
              ) : (
                <div className="space-y-4">
                  <ExpenseSearchFilter expenses={expenses} onFilter={setFilteredExpenses} />
                  {filteredExpenses.length > 0 ? (
                    <div className="space-y-3">
                      {filteredExpenses.map((expense, index) => (
                        <ExpenseCard
                          key={expense.id}
                          expense={expense}
                          index={index}
                          baseCurrency={currency}
                          onUpdate={loadTripData}
                        />
                      ))}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-brand-ink/15 bg-white/60 py-12 text-center text-brand-muted">
                      <p className="text-sm font-semibold">No expenses match your search query</p>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {/* TAB 3: SETTLEMENT */}
          {activeTab === "settlement" && (
            <motion.div
              key="settlement"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-serif-display text-2xl font-normal text-brand-ink">Debt Simplification Matrix</h2>
                  <p className="mt-0.5 text-xs text-brand-muted">
                    Minimal transaction route computed to settle all shared expenses.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="primary"
                    onClick={() => handleOpenPaymentModal()}
                    className="text-xs py-2 px-3 gap-1.5"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Record Payment</span>
                  </Button>
                  <Button
                    variant="secondary"
                    onClick={handleSendReminders}
                    className="text-xs py-2 px-3"
                  >
                    Remind
                  </Button>
                  <Button variant="secondary" onClick={loadSettlement} className="text-xs py-2 px-3">
                    Recompute
                  </Button>
                </div>
              </div>

              {settlements.length === 0 ? (
                <EmptyState
                  title="All Settled Up!"
                  description="There are no outstanding debts or split balances for this trip."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {settlements.map((s, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col gap-3 rounded-2xl border border-brand-ink/10 bg-white/95 p-5 shadow-neu-sm sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-bg-mid text-base text-brand-orange">
                          💸
                        </div>
                        <div>
                          <div className="text-xs font-semibold text-brand-muted">
                            {s.from_user?.name || "Member"} owes {s.to_user?.name || "Member"}
                          </div>
                          <div className="mt-0.5 text-lg font-bold text-brand-ink">
                            {formatAmount(s.amount, currency)}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                            s.status === "settled"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-brand-star/20 text-amber-800"
                          }`}
                        >
                          {s.status === "settled" ? "Settled" : "Pending"}
                        </span>
                        <Button
                          variant="primary"
                          onClick={() => handleOpenPaymentModal(s)}
                          className="text-xs py-1.5 px-3"
                        >
                          Settle Up
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Settled Payment History */}
              {settlementPayments.length > 0 && (
                <div className="mt-8 border-t border-brand-ink/10 pt-6">
                  <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-serif-display text-xl font-normal text-brand-ink">Payment History</h3>
                      <p className="text-xs text-brand-muted">
                        Record of settled debts between group members
                      </p>
                    </div>
                    <span className="w-fit rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700">
                      {settlementPayments.length} Settled {settlementPayments.length === 1 ? "Payment" : "Payments"}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {settlementPayments.map((p) => (
                      <div
                        key={p.id}
                        className="flex flex-col gap-3 rounded-xl border border-brand-ink/10 bg-white p-4 shadow-neu-sm sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                            <CheckCircle2 className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-xs font-bold text-brand-ink">
                              {p.from_user?.name || "Member"} paid {p.to_user?.name || "Member"}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-brand-muted">
                              <span>{new Date(p.created_at).toLocaleDateString()}</span>
                              <span>•</span>
                              <span className="font-semibold uppercase text-brand-orange">
                                {p.payment_method?.replace("_", " ")}
                              </span>
                              {p.notes && (
                                <>
                                  <span>•</span>
                                  <span className="italic">&quot;{p.notes}&quot;</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="text-base font-bold text-emerald-700">
                            {formatAmount(p.amount, p.currency || currency)}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              p.status === "completed"
                                ? "bg-emerald-50 text-emerald-700"
                                : p.status === "cancelled"
                                ? "bg-red-50 text-red-700"
                                : "bg-brand-star/20 text-amber-700"
                            }`}
                          >
                            {p.status || "completed"}
                          </span>
                          <button
                            onClick={() => handleDeletePayment(p.id)}
                            title="Remove payment record"
                            className="rounded-lg p-1.5 text-brand-light transition-colors hover:bg-red-50 hover:text-red-500"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* TAB 4: INTERACTIVE MAP */}
          {activeTab === "map" && (
            <motion.div
              key="map"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="mb-6">
                <h2 className="font-serif-display text-2xl font-normal text-brand-ink">Interactive Route Map</h2>
                <p className="mt-0.5 text-xs text-brand-muted">Visualized coordinates and waypoints for all scheduled activities.</p>
              </div>

              <div className="h-[420px] overflow-hidden rounded-3xl border border-brand-ink/10 bg-brand-bg-mid shadow-warm-bar sm:h-[550px]">
                <TripActivityMap activities={activities} />
              </div>
            </motion.div>
          )}

          {/* TAB 5: PEOPLE & ACTIVITY */}
          {activeTab === "people" && (
            <motion.div
              key="people"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              <div className="mb-6">
                <h2 className="font-serif-display text-2xl font-normal text-brand-ink">People & Trip Activity</h2>
                <p className="mt-0.5 text-xs text-brand-muted">
                  Manage who can access this trip and follow shared updates.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 items-start">
                <MembersPanel
                  tripId={tripId}
                  members={members}
                  currentUserId={user?.id}
                  creatorId={trip.created_by}
                  currentUserRole={currentUserRole}
                  onMembersChanged={loadTripData}
                  showToast={showToast}
                />
                <TripActivityFeed tripId={tripId} />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <section className="mt-12">
          <ReviewsSection
            targetType="trip"
            targetId={trip.id}
            title="Trip Reviews & Feedback"
          />
        </section>
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showEditTrip && (
          <EditTripModal
            trip={trip}
            onClose={() => setShowEditTrip(false)}
            onSuccess={(updated) => {
              setTrip(updated);
              setShowEditTrip(false);
              showToast("Trip updated successfully", "success");
            }}
            showToast={showToast}
          />
        )}

        {showAddExpense && (
          <AddExpenseModal
            tripId={tripId}
            onClose={() => setShowAddExpense(false)}
            onExpenseAdded={() => {
              loadTripData();
              setShowAddExpense(false);
              showToast("Expense recorded", "success");
            }}
          />
        )}

        {editingActivity && (
          <EditActivityModal
            activity={editingActivity}
            onClose={() => setEditingActivity(null)}
            onSuccess={(updated) => {
              setActivities(activities.map((a) => (a.id === updated.id ? updated : a)));
              setEditingActivity(null);
              showToast("Activity updated", "success");
            }}
            showToast={showToast}
          />
        )}

        {showAddActivity && (
          <AddActivityModal
            tripId={tripId}
            defaultDate={defaultActivityDate}
            startDate={trip.start_date}
            endDate={trip.end_date}
            destination={trip.destination}
            initialSuggestion={aiActivitySuggestion}
            onClose={() => {
              setShowAddActivity(false);
              setDefaultActivityDate(undefined);
              setAiActivitySuggestion(undefined);
            }}
            onSuccess={(newActivity) => {
              setActivities((prev) => [...prev, newActivity]);
              setShowAddActivity(false);
              setDefaultActivityDate(undefined);
              setAiActivitySuggestion(undefined);
            }}
            showToast={showToast}
          />
        )}

        {showChat && (
          <TripChatDrawer
            tripId={tripId}
            tripTitle={trip.title}
            currentUserId={user?.id}
            currentUserName={user?.name || user?.email}
            onClose={() => setShowChat(false)}
            showToast={showToast}
          />
        )}

        {showAIAssistant && (
          <TripAIAssistantDrawer
            tripId={tripId}
            tripTitle={trip.title}
            destination={trip.destination}
            initialQuestion={aiInitialQuestion}
            canEdit={canEditTrip}
            onClose={() => setShowAIAssistant(false)}
            onAddSuggestion={handleAddAISuggestion}
            showToast={showToast}
          />
        )}

        {showInviteLink && (
          <InviteLinkModal
            tripId={tripId}
            tripTitle={trip.title}
            onClose={() => setShowInviteLink(false)}
            showToast={showToast}
          />
        )}

        {showCreateTemplate && (
          <CreateTemplateModal
            isOpen={showCreateTemplate}
            onClose={() => setShowCreateTemplate(false)}
            onTemplateCreated={() => {
              setShowCreateTemplate(false);
              showToast("Blueprint published from this trip", "success");
            }}
            initialValues={{
              title: trip.title,
              location: trip.destination,
              days: blueprintDays,
              description: trip.description,
            }}
            initialItinerary={blueprintItinerary}
            itinerarySourceLabel={`${blueprintItinerary.length} stop${
              blueprintItinerary.length === 1 ? "" : "s"
            } from this trip`}
          />
        )}

        {showRecordPayment && (
          <RecordPaymentModal
            isOpen={showRecordPayment}
            onClose={() => {
              setShowRecordPayment(false);
              setSelectedSettlementForPayment(null);
            }}
            tripId={tripId}
            currency={currency}
            defaultFromUserId={selectedSettlementForPayment?.from_user_id}
            defaultToUserId={selectedSettlementForPayment?.to_user_id}
            defaultAmount={selectedSettlementForPayment?.amount}
            members={members}
            onPaymentRecorded={() => {
              loadSettlement();
              loadTripData();
            }}
            showToast={showToast}
          />
        )}
        {showDeletePaymentModal && (
          <ConfirmModal
            isOpen={showDeletePaymentModal}
            onClose={() => {
              setShowDeletePaymentModal(false);
              setDeletingPaymentId(null);
            }}
            title="Remove Payment Record"
            message="Remove this payment record? Outstanding balances will update."
            confirmLabel="Remove"
            variant="destructive"
            onConfirm={handleConfirmDeletePayment}
          />
        )}

        {showDeleteActivityModal && (
          <ConfirmModal
            isOpen={showDeleteActivityModal}
            onClose={() => {
              setShowDeleteActivityModal(false);
              setDeletingActivityId(null);
            }}
            title="Delete Activity"
            message="Delete this activity?"
            confirmLabel="Delete Activity"
            variant="destructive"
            onConfirm={handleConfirmDeleteActivity}
          />
        )}

        {showDeleteExpenseModal && (
          <ConfirmModal
            isOpen={showDeleteExpenseModal}
            onClose={() => {
              setShowDeleteExpenseModal(false);
              setDeletingExpenseId(null);
            }}
            title="Delete Expense"
            message="Delete this expense?"
            confirmLabel="Delete Expense"
            variant="destructive"
            onConfirm={handleConfirmDeleteExpense}
          />
        )}
      </AnimatePresence>

      <Toast toasts={toasts} onRemove={removeToast} />
    </>
  );
}
