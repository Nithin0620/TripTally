"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { expensesApi } from "@/lib/api/expenses";
import { settlementApi, SettlementResponse } from "@/lib/api/misc";
import { useToast } from "@/hooks/useToast";
import { useAuth } from "@/contexts/AuthContext";
import { useRealtimeTrip } from "@/hooks/useRealtimeTrip";
import { DEFAULT_CURRENCY, formatAmount } from "@/utils/currency";
import Toast from "@/components/ui/Toast";
import Button from "@/components/ui/Button";
import Skeleton from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import AddExpenseModal from "@/components/expenses/AddExpenseModal";
import EditExpenseModal from "@/components/expenses/EditExpenseModal";
import ExpenseCard from "@/components/expenses/ExpenseCard";
import ExpenseSearchFilter from "@/components/expenses/ExpenseSearchFilter";
import BalanceSummary from "@/components/expenses/BalanceSummary";
import ExpenseAnalytics from "@/components/expenses/ExpenseAnalytics";
import InviteSection from "@/components/expenses/InviteSection";
import RealtimePresence from "@/components/trips/RealtimePresence";
import Link from "next/link";
import {
  CreditCard,
  Plus,
  ArrowLeft,
  DollarSign,
  Receipt,
  TrendingUp,
  ArrowRight,
  ListFilter,
  BarChart3,
} from "lucide-react";

type ExpenseView = "list" | "analytics";

export default function ExpensesPage() {
  const params = useParams();
  const tripId = params?.tripId as string;
  const { toasts, showToast, removeToast } = useToast();
  const { user } = useAuth();

  const [expenses, setExpenses] = useState<any[]>([]);
  const [filteredExpenses, setFilteredExpenses] = useState<any[]>([]);
  const [settlement, setSettlement] = useState<SettlementResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [view, setView] = useState<ExpenseView>("list");
  const [showAddExpense, setShowAddExpense] = useState(false);
  const [editingExpense, setEditingExpense] = useState<any>(null);

  const loadExpenses = async () => {
    try {
      setLoading(true);
      setLoadError(null);
      const res = await expensesApi.getExpenses(tripId);

      if (res.error) {
        setLoadError(res.error);
        showToast(res.error, "error");
        return;
      }

      const expenseData = res.data?.expenses || [];
      setExpenses(expenseData);
      setFilteredExpenses(expenseData);

      const settlementRes = await settlementApi.getSettlement(tripId);
      if (!settlementRes.error && settlementRes.data?.settlements) {
        setSettlement(settlementRes.data);
      }
    } catch (error) {
      console.error("Error loading expenses:", error);
      setLoadError("Failed to load expenses");
      showToast("Failed to load expenses", "error");
    } finally {
      setLoading(false);
    }
  };

  const handleExpenseChange = useCallback(() => {
    loadExpenses();
  }, [tripId]);

  const { onlineMembers, isConnected } = useRealtimeTrip({
    tripId,
    userId: user?.id,
    userName: user?.name || user?.email,
    onExpenseChange: handleExpenseChange,
  });

  const handleExpenseAdded = () => {
    setShowAddExpense(false);
    loadExpenses();
    showToast("Expense added successfully", "success");
  };

  useEffect(() => {
    if (!tripId) return;
    loadExpenses();
  }, [tripId]);

  const currency = settlement?.currency || expenses[0]?.currency || DEFAULT_CURRENCY;
  const totalSpent =
    settlement?.summary?.totalExpensed ??
    expenses.reduce((sum, e) => sum + (e.amount || 0), 0);

  return (
    <div className="min-h-screen pt-24 pb-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Top Breadcrumb & Presence */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Link
          href={`/trips/${tripId}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-muted transition-colors hover:text-brand-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Trip Overview</span>
        </Link>

        <RealtimePresence
          onlineMembers={onlineMembers}
          isConnected={isConnected}
          currentUserId={user?.id}
        />
      </div>

      {/* Header Banner */}
      <div className="mb-8 flex flex-col gap-5 border-b border-brand-ink/10 pb-6 md:flex-row md:items-end md:justify-between">
        <div className="min-w-0">
          <div className="mb-2 flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-brand-orange" />
            <span className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Financial Ledger & Split Center
            </span>
          </div>
          <h1 className="font-serif-display text-3xl font-normal tracking-tight text-brand-ink sm:text-4xl">
            Trip Expenses & Settlement
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-brand-muted">
            Track who paid, split bills equally or customly, and settle group balances.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => setShowAddExpense(true)}
          className="w-full shrink-0 gap-1.5 px-4 py-2.5 text-xs sm:w-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add New Expense</span>
        </Button>
      </div>

      {/* Metrics Row */}
      <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-brand-ink/10 bg-white/90 p-4 shadow-neu-sm backdrop-blur-sm">
          <div className="flex items-center gap-2 text-brand-muted">
            <DollarSign className="h-4 w-4 text-brand-orange" />
            <span className="text-xs font-semibold uppercase tracking-wider">Total Group Spend</span>
          </div>
          <span className="mt-1 block break-words text-2xl font-bold tabular-nums text-brand-ink">
            {formatAmount(totalSpent, currency)}
          </span>
        </div>

        <div className="rounded-2xl border border-brand-ink/10 bg-white/90 p-4 shadow-neu-sm backdrop-blur-sm">
          <div className="flex items-center gap-2 text-brand-muted">
            <Receipt className="h-4 w-4 text-brand-orange" />
            <span className="text-xs font-semibold uppercase tracking-wider">Logged Receipts</span>
          </div>
          <span className="mt-1 block text-2xl font-bold text-brand-ink">
            {expenses.length} {expenses.length === 1 ? "bill" : "bills"}
          </span>
        </div>

        <div className="rounded-2xl border border-brand-ink/10 bg-white/90 p-4 shadow-neu-sm backdrop-blur-sm">
          <div className="flex items-center gap-2 text-brand-muted">
            <TrendingUp className="h-4 w-4 text-brand-orange" />
            <span className="text-xs font-semibold uppercase tracking-wider">Settlement Route</span>
          </div>
          <span className="mt-1 block text-2xl font-bold text-brand-ink">
            {settlement?.settlements?.length || 0} transfers
          </span>
        </div>
      </div>

      {/* Main Split Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left: Expense List / Analytics */}
        <div className={`min-w-0 space-y-4 ${view === "analytics" ? "lg:col-span-3" : "lg:col-span-2"}`}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="inline-flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full border border-brand-ink/10 bg-white/70 p-1 shadow-neu-inset-sm backdrop-blur">
              <button
                type="button"
                onClick={() => setView("list")}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  view === "list"
                    ? "bg-brand-ink text-white shadow-neu-sm"
                    : "text-brand-muted hover:bg-brand-bg-soft hover:text-brand-ink"
                }`}
              >
                <ListFilter className="h-3.5 w-3.5" />
                <span>Expense List ({expenses.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setView("analytics")}
                className={`flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  view === "analytics"
                    ? "bg-brand-ink text-white shadow-neu-sm"
                    : "text-brand-muted hover:bg-brand-bg-soft hover:text-brand-ink"
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Visual Analytics</span>
              </button>
            </div>
            <span className="text-xs font-semibold text-brand-muted">
              {expenses.length} total {expenses.length === 1 ? "entry" : "entries"}
            </span>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((n) => (
                <Skeleton key={n} className="h-24 w-full rounded-2xl" />
              ))}
            </div>
          ) : loadError ? (
            <ErrorState
              title="Couldn't load expenses"
              message={loadError}
              onRetry={loadExpenses}
            />
          ) : view === "analytics" ? (
            <ExpenseAnalytics expenses={expenses} currency={currency} />
          ) : expenses.length === 0 ? (
            <EmptyState
              title="No expenses logged yet"
              description="Keep group finances clear and fair. Add your first restaurant bill, rental car, or hotel cost."
              actionLabel="+ Add First Expense"
              onAction={() => setShowAddExpense(true)}
            />
          ) : (
            <>
              <ExpenseSearchFilter expenses={expenses} onFilter={setFilteredExpenses} />
              {filteredExpenses.length > 0 ? (
                <div className="space-y-3">
                  {filteredExpenses.map((expense, index) => (
                    <ExpenseCard
                      key={expense.id}
                      expense={expense}
                      index={index}
                      baseCurrency={currency}
                      onUpdate={loadExpenses}
                      onEdit={(exp) => setEditingExpense(exp)}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-brand-ink/15 bg-white/60 py-12 text-center text-brand-muted">
                  <p className="text-sm font-semibold">No expenses match your search query</p>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right: Balance & Invite Sidebar */}
        <div className="min-w-0 space-y-6">
          {settlement && (
            <BalanceSummary
              settlement={settlement}
              currency={currency}
              currentUserId={user?.id}
            />
          )}
          <InviteSection tripId={tripId} onInviteSent={() => {}} />
        </div>
      </div>

      {/* Debt Settlement Matrix */}
      <AnimatePresence>
        {settlement?.settlements && settlement.settlements.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-10 rounded-3xl border border-brand-ink/10 bg-white/95 p-5 shadow-warm-bar backdrop-blur-md sm:p-8"
          >
            <div className="mb-6 flex flex-col gap-3 border-b border-brand-ink/10 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="font-serif-display text-xl font-normal text-brand-ink">
                  Optimized Settlement Plan
                </h2>
                <p className="mt-0.5 text-xs text-brand-muted">
                  Minimal transfer route computed to settle all debts with zero circular payments.
                </p>
              </div>
              <span className="w-fit rounded-full bg-brand-bg-mid px-3 py-1 text-xs font-bold text-brand-ink">
                Algorithm: Greedy Flow
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {settlement.settlements.map((s: any, index: number) => (
                <div
                  key={index}
                  className="flex flex-col gap-3 rounded-2xl border border-brand-ink/10 bg-brand-bg-soft/60 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-bg-mid text-base text-brand-orange">
                      💸
                    </div>
                    <div className="min-w-0">
                      <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs font-semibold text-brand-muted">
                        <strong className="truncate text-brand-ink">
                          {s.from_user?.name || s.from}
                        </strong>
                        <ArrowRight className="h-3 w-3 shrink-0 text-brand-light" />
                        <strong className="truncate text-brand-ink">
                          {s.to_user?.name || s.to}
                        </strong>
                      </div>
                      <div className="mt-0.5 text-lg font-bold tabular-nums text-brand-ink">
                        {formatAmount(s.amount, currency)}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`w-fit shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                      s.status === "settled"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-brand-star/20 text-amber-800"
                    }`}
                  >
                    {s.status === "settled" ? "Settled" : "Pending Transfer"}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Add Expense Modal */}
      {showAddExpense && (
        <AddExpenseModal
          tripId={tripId}
          onClose={() => setShowAddExpense(false)}
          onExpenseAdded={handleExpenseAdded}
        />
      )}

      {/* Edit Expense Modal */}
      {editingExpense && (
        <EditExpenseModal
          expense={editingExpense}
          tripId={tripId}
          onClose={() => setEditingExpense(null)}
          onSuccess={() => {
            setEditingExpense(null);
            loadExpenses();
          }}
          showToast={showToast}
        />
      )}

      <Toast toasts={toasts} onRemove={removeToast} />
    </div>
  );
}
