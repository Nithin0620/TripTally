"use client";

import { useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
import { Expense } from "@/types";
import { convertAmount, formatAmount } from "@/utils/currency";
import EmptyState from "@/components/ui/EmptyState";
import {
  PieChart as PieIcon,
  BarChart3,
  TrendingUp,
  DollarSign,
  Wallet,
  CalendarDays,
} from "lucide-react";

interface ExpenseAnalyticsProps {
  expenses: Expense[];
  budgetLimit?: number;
  currency?: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  food: "#f39419",
  accommodation: "#1d1a1c",
  transport: "#e0a545",
  activities: "#ff4d5e",
  shopping: "#10B981",
  general: "#8a7f83",
  flights: "#06B6D4",
  other: "#c9b6ab",
};

const DEFAULT_COLOR = "#f39419";
const AXIS_TICK = { fontSize: 11, fill: "#8a7f83" };

function amountInCurrency(expense: Expense, currency: string) {
  return convertAmount(expense.amount, expense.currency, expense.exchange_rate, currency);
}

function truncateLabel(value: string, max = 12) {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

export default function ExpenseAnalytics({
  expenses,
  budgetLimit,
  currency = "INR",
}: ExpenseAnalyticsProps) {
  const categoryData = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const exp of expenses) {
      const cat = (exp.category || "general").toLowerCase();
      totals[cat] = (totals[cat] || 0) + amountInCurrency(exp, currency);
    }
    return Object.entries(totals)
      .map(([name, value]) => ({
        name: name.charAt(0).toUpperCase() + name.slice(1),
        rawCategory: name,
        value: Number(value.toFixed(2)),
      }))
      .sort((a, b) => b.value - a.value);
  }, [expenses, currency]);

  const memberData = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const exp of expenses) {
      const payer = exp.paidByUser?.name || exp.users?.name || "Unknown";
      totals[payer] = (totals[payer] || 0) + amountInCurrency(exp, currency);
    }
    return Object.entries(totals).map(([name, amount]) => ({
      name,
      amount: Number(amount.toFixed(2)),
    }));
  }, [expenses, currency]);

  const dailyData = useMemo(() => {
    const totals: Record<string, { label: string; amount: number }> = {};
    for (const exp of expenses) {
      const dateValue = new Date(exp.expense_date || exp.created_at);
      if (Number.isNaN(dateValue.getTime())) continue;

      const key = dateValue.toISOString().slice(0, 10);
      const label = dateValue.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      if (!totals[key]) totals[key] = { label, amount: 0 };
      totals[key].amount += amountInCurrency(exp, currency);
    }

    return Object.entries(totals)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => ({
        date: value.label,
        sortKey: key,
        amount: Number(value.amount.toFixed(2)),
      }));
  }, [expenses, currency]);

  const totalSpent = useMemo(
    () => expenses.reduce((sum, exp) => sum + amountInCurrency(exp, currency), 0),
    [expenses, currency]
  );

  const averagePerDay = dailyData.length > 0 ? totalSpent / dailyData.length : 0;

  const budgetProgress = useMemo(() => {
    if (!budgetLimit || budgetLimit <= 0) return null;
    return Math.round((totalSpent / budgetLimit) * 100);
  }, [totalSpent, budgetLimit]);

  if (expenses.length === 0) {
    return (
      <EmptyState
        icon={<PieIcon className="h-6 w-6 text-brand-orange" />}
        title="No expenses recorded yet"
        description="Analytics and spending charts will appear once you add your first expense."
      />
    );
  }

  const statCard =
    "min-w-0 rounded-2xl border border-brand-ink/10 bg-white/90 p-4 shadow-neu-sm";

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        <div className={statCard}>
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-brand-muted">
            <DollarSign className="h-4 w-4 shrink-0 text-brand-orange" />
            <span className="truncate">Total Spent</span>
          </div>
          <div className="break-words text-lg font-bold tabular-nums text-brand-ink sm:text-xl">
            {formatAmount(totalSpent, currency)}
          </div>
        </div>

        <div className={statCard}>
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-brand-muted">
            <Wallet className="h-4 w-4 shrink-0 text-emerald-600" />
            <span className="truncate">Budget Limit</span>
          </div>
          <div className="break-words text-lg font-bold tabular-nums text-brand-ink sm:text-xl">
            {budgetLimit ? formatAmount(budgetLimit, currency) : "Not Set"}
          </div>
        </div>

        <div className={statCard}>
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-brand-muted">
            <CalendarDays className="h-4 w-4 shrink-0 text-brand-star" />
            <span className="truncate">Daily Average</span>
          </div>
          <div className="break-words text-lg font-bold tabular-nums text-brand-ink sm:text-xl">
            {formatAmount(averagePerDay, currency)}
          </div>
        </div>

        <div className={statCard}>
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-brand-muted">
            <PieIcon className="h-4 w-4 shrink-0 text-brand-orange" />
            <span className="truncate">Top Category</span>
          </div>
          <div className="truncate text-lg font-bold text-brand-ink sm:text-xl">
            {categoryData[0]?.name || "None"}
          </div>
        </div>

        <div className={statCard}>
          <div className="mb-1 flex items-center gap-2 text-xs font-semibold text-brand-muted">
            <TrendingUp className="h-4 w-4 shrink-0 text-brand-heart" />
            <span className="truncate">Total Expenses</span>
          </div>
          <div className="text-lg font-bold text-brand-ink sm:text-xl">
            {expenses.length}
          </div>
        </div>
      </div>

      {budgetProgress !== null && budgetLimit && (
        <div className="rounded-2xl border border-brand-ink/10 bg-white/90 p-4 shadow-neu-sm">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-brand-muted">
            <span>Budget Utilization</span>
            <span
              className={
                budgetProgress > 90
                  ? "font-bold text-red-600"
                  : budgetProgress > 75
                  ? "font-bold text-amber-600"
                  : "font-bold text-emerald-600"
              }
            >
              {budgetProgress}% ({formatAmount(totalSpent, currency)} / {formatAmount(budgetLimit, currency)})
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-brand-bg-mid">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                budgetProgress > 90 ? "bg-red-500" : budgetProgress > 75 ? "bg-amber-500" : "bg-brand-orange"
              }`}
              style={{ width: `${Math.min(budgetProgress, 100)}%` }}
            />
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-brand-ink/10 bg-white/90 p-5 shadow-neu-sm">
          <div className="mb-4 flex items-center gap-2">
            <PieIcon className="h-4 w-4 text-brand-orange" />
            <h3 className="text-sm font-bold text-brand-ink">Expense by Category</h3>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={CATEGORY_COLORS[entry.rawCategory] || DEFAULT_COLOR}
                    />
                  ))}
                </Pie>
                <Tooltip formatter={(val: any) => formatAmount(Number(val), currency)} />
                <Legend
                  verticalAlign="bottom"
                  height={36}
                  formatter={(val: string) => (
                    <span className="text-xs text-brand-muted">{val}</span>
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-brand-ink/10 bg-white/90 p-5 shadow-neu-sm">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-emerald-600" />
            <h3 className="text-sm font-bold text-brand-ink">Spending by Member</h3>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={memberData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
                <XAxis
                  dataKey="name"
                  tick={AXIS_TICK}
                  interval="preserveStartEnd"
                  tickFormatter={(value: string) => truncateLabel(value)}
                />
                <YAxis tick={AXIS_TICK} width={45} />
                <Tooltip formatter={(val: any) => formatAmount(Number(val), currency)} />
                <Bar dataKey="amount" fill="#f39419" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="min-w-0 rounded-2xl border border-brand-ink/10 bg-white/90 p-5 shadow-neu-sm">
        <div className="mb-4 flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-brand-orange" />
          <h3 className="text-sm font-bold text-brand-ink">Daily Spending</h3>
        </div>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dailyData} margin={{ top: 10, right: 10, left: 0, bottom: 20 }}>
              <XAxis
                dataKey="date"
                tick={AXIS_TICK}
                interval="preserveStartEnd"
              />
              <YAxis tick={AXIS_TICK} width={45} />
              <Tooltip formatter={(val: any) => formatAmount(Number(val), currency)} />
              <Bar dataKey="amount" fill="#1d1a1c" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
