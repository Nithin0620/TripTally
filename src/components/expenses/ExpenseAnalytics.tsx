"use client";

import { useMemo } from "react";
import {
  PieChart as RePieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
} from "recharts";
import { Expense } from "@/types";
import { convertAmount, formatAmount } from "@/utils/currency";
import EmptyState from "@/components/ui/EmptyState";
import { getCategoryMeta } from "@/lib/expenseCategories";
import {
  PieChart as PieIcon,
  Users,
  Wallet,
  CalendarDays,
  Target,
  Receipt,
  TrendingUp,
} from "lucide-react";

interface ExpenseAnalyticsProps {
  expenses: Expense[];
  budgetLimit?: number;
  currency?: string;
}

const AXIS_TICK = { fontSize: 11, fill: "#8a7f83" };
const MEMBER_COLORS = [
  "#f39419",
  "#e0a545",
  "#ff4d5e",
  "#10b981",
  "#06b6d4",
  "#8a7f83",
  "#c9b6ab",
  "#d97f0e",
];

function amountInCurrency(expense: Expense, currency: string) {
  return convertAmount(expense.amount, expense.currency, expense.exchange_rate, currency);
}

function truncateLabel(value: string, max = 12) {
  return value.length > max ? `${value.slice(0, max)}…` : value;
}

function compactNumber(value: number) {
  if (value >= 1000) {
    const scaled = value / 1000;
    return `${scaled % 1 === 0 ? scaled.toFixed(0) : scaled.toFixed(1)}k`;
  }
  return `${value}`;
}

function ChartTooltip({ active, payload, label, currency }: any) {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="rounded-xl border border-brand-ink/10 bg-white/95 px-3 py-2 shadow-neu-glass backdrop-blur-md">
      {label !== undefined && label !== "" && (
        <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-brand-muted">
          {label}
        </p>
      )}
      <p className="text-sm font-bold tabular-nums text-brand-ink">
        {formatAmount(Number(payload[0]?.value ?? 0), currency)}
      </p>
    </div>
  );
}

function SectionHeading({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-4 flex items-start gap-3">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-bg-mid text-brand-orange">
        {icon}
      </div>
      <div className="min-w-0">
        <h3 className="text-sm font-bold text-brand-ink">{title}</h3>
        {subtitle && <p className="truncate text-[11px] text-brand-muted">{subtitle}</p>}
      </div>
    </div>
  );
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
    const grandTotal = Object.values(totals).reduce((sum, value) => sum + value, 0);
    return Object.entries(totals)
      .map(([rawCategory, value]) => {
        const meta = getCategoryMeta(rawCategory);
        return {
          name: meta.label,
          rawCategory,
          value: Number(value.toFixed(2)),
          color: meta.color,
          pct: grandTotal > 0 ? Math.round((value / grandTotal) * 100) : 0,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [expenses, currency]);

  const memberData = useMemo(() => {
    const totals: Record<string, number> = {};
    for (const exp of expenses) {
      const payer = exp.paidByUser?.name || exp.users?.name || "Unknown";
      totals[payer] = (totals[payer] || 0) + amountInCurrency(exp, currency);
    }
    return Object.entries(totals)
      .map(([name, amount]) => ({
        name,
        amount: Number(amount.toFixed(2)),
      }))
      .sort((a, b) => b.amount - a.amount);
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

  const topCategory = categoryData[0];
  const remaining =
    budgetLimit && budgetLimit > 0 ? budgetLimit - totalSpent : 0;
  const budgetTone =
    budgetProgress === null
      ? "text-brand-muted"
      : budgetProgress > 90
      ? "text-red-600"
      : budgetProgress > 75
      ? "text-amber-600"
      : "text-emerald-600";

  const statCards = [
    {
      label: "Total Spent",
      value: formatAmount(totalSpent, currency),
      hint: `${formatAmount(averagePerDay, currency)} / day avg`,
      color: "#f39419",
      tint: "#fef2e2",
      Icon: Wallet,
    },
    {
      label: "Top Category",
      value: topCategory?.name || "None",
      hint: topCategory ? `${formatAmount(topCategory.value, currency)} · ${topCategory.pct}%` : undefined,
      color: topCategory?.color || "#e0a545",
      tint: "#fbf2df",
      Icon: PieIcon,
    },
    {
      label: "Budget",
      value: budgetLimit ? formatAmount(budgetLimit, currency) : "Not Set",
      hint:
        budgetProgress === null
          ? "Set a limit to track"
          : `${budgetProgress}% utilized`,
      color: "#10b981",
      tint: "#e5f8f0",
      Icon: Target,
    },
    {
      label: "Entries",
      value: `${expenses.length}`,
      hint: `${dailyData.length} day${dailyData.length === 1 ? "" : "s"} tracked`,
      color: "#ff4d5e",
      tint: "#ffe8ea",
      Icon: Receipt,
    },
  ];

  return (
    <div className="space-y-5">
      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-3.5 lg:grid-cols-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className="group relative overflow-hidden rounded-2xl border border-brand-ink/10 bg-white/90 p-4 shadow-neu-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-neu"
          >
            <div className="flex items-center justify-between gap-2">
              <div
                className="flex h-9 w-9 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-105"
                style={{ backgroundColor: card.tint, color: card.color }}
              >
                <card.Icon className="h-4 w-4" />
              </div>
              <TrendingUp className="h-4 w-4 text-brand-ink/10" />
            </div>
            <div className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
              {card.label}
            </div>
            <div className="mt-0.5 break-words text-lg font-bold tabular-nums text-brand-ink sm:text-xl">
              {card.value}
            </div>
            {card.hint && (
              <div className="mt-0.5 truncate text-[11px] font-medium text-brand-light">
                {card.hint}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Budget utilization */}
      {budgetProgress !== null && budgetLimit && (
        <div className="overflow-hidden rounded-2xl border border-brand-ink/10 bg-white/90 p-5 shadow-neu-sm">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-brand-muted">
                <Target className="h-3.5 w-3.5 text-brand-orange" />
                Budget Utilization
              </div>
              <div className="mt-1 text-xl font-bold tabular-nums text-brand-ink">
                {formatAmount(totalSpent, currency)}
                <span className="ml-1 text-xs font-medium text-brand-muted">
                  of {formatAmount(budgetLimit, currency)}
                </span>
              </div>
            </div>
            <div
              className={`rounded-full bg-brand-bg-mid px-3 py-1 text-sm font-bold tabular-nums ${budgetTone}`}
            >
              {budgetProgress}%
            </div>
          </div>
          <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-brand-bg-mid">
            <div
              className={`h-full rounded-full transition-all duration-700 ${
                budgetProgress > 90
                  ? "bg-gradient-to-r from-red-500 to-rose-500"
                  : budgetProgress > 75
                  ? "bg-gradient-to-r from-amber-400 to-brand-orange"
                  : "bg-gradient-to-r from-emerald-400 to-brand-orange"
              }`}
              style={{ width: `${Math.min(Math.max(budgetProgress, 2), 100)}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-brand-muted">
            <span>
              {remaining >= 0
                ? `${formatAmount(remaining, currency)} remaining`
                : `${formatAmount(Math.abs(remaining), currency)} over budget`}
            </span>
            <span>{budgetProgress}% used</span>
          </div>
        </div>
      )}

      {/* Category + Member */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="min-w-0 rounded-2xl border border-brand-ink/10 bg-white/90 p-5 shadow-neu-sm">
          <SectionHeading
            icon={<PieIcon className="h-4 w-4" />}
            title="Spending by Category"
            subtitle={`${categoryData.length} categor${categoryData.length === 1 ? "y" : "ies"}`}
          />
          <div className="grid items-center gap-4 sm:grid-cols-2">
            <div className="relative mx-auto h-52 w-full max-w-[220px]">
              <ResponsiveContainer width="100%" height="100%">
                <RePieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={62}
                    outerRadius={92}
                    paddingAngle={3}
                    dataKey="value"
                    nameKey="name"
                    stroke="none"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip currency={currency} />} />
                </RePieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-brand-muted">
                  Total
                </span>
                <span className="text-base font-bold tabular-nums text-brand-ink">
                  {formatAmount(totalSpent, currency)}
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {categoryData.map((cat) => (
                <div key={cat.rawCategory} className="flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: cat.color }}
                  />
                  <span className="flex-1 truncate text-xs font-medium text-brand-ink">
                    {cat.name}
                  </span>
                  <span className="text-xs font-semibold tabular-nums text-brand-muted">
                    {formatAmount(cat.value, currency)}
                  </span>
                  <span className="w-9 text-right text-[11px] font-semibold tabular-nums text-brand-light">
                    {cat.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="min-w-0 rounded-2xl border border-brand-ink/10 bg-white/90 p-5 shadow-neu-sm">
          <SectionHeading
            icon={<Users className="h-4 w-4" />}
            title="Spending by Member"
            subtitle="Who has paid the most"
          />
          <div
            className="w-full"
            style={{ height: Math.max(memberData.length * 46, 200) }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={memberData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 0, bottom: 4 }}
                barCategoryGap={14}
              >
                <CartesianGrid horizontal={false} stroke="rgba(29,26,28,0.06)" />
                <XAxis
                  type="number"
                  tick={AXIS_TICK}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value: number) => compactNumber(value)}
                />
                <YAxis
                  dataKey="name"
                  type="category"
                  tick={AXIS_TICK}
                  width={78}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(value: string) => truncateLabel(value, 10)}
                />
                <Tooltip
                  cursor={{ fill: "rgba(243,148,25,0.06)" }}
                  content={<ChartTooltip currency={currency} />}
                />
                <Bar dataKey="amount" radius={[0, 8, 8, 0]} barSize={18}>
                  {memberData.map((_, index) => (
                    <Cell
                      key={`member-${index}`}
                      fill={MEMBER_COLORS[index % MEMBER_COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Daily spending */}
      <div className="min-w-0 rounded-2xl border border-brand-ink/10 bg-white/90 p-5 shadow-neu-sm">
        <SectionHeading
          icon={<CalendarDays className="h-4 w-4" />}
          title="Daily Spending Trend"
          subtitle={`${formatAmount(averagePerDay, currency)} average per active day`}
        />
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={dailyData}
              margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
            >
              <defs>
                <linearGradient id="dailyFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f39419" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#f39419" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="rgba(29,26,28,0.06)" />
              <XAxis
                dataKey="date"
                tick={AXIS_TICK}
                axisLine={false}
                tickLine={false}
                interval="preserveStartEnd"
              />
              <YAxis
                tick={AXIS_TICK}
                width={45}
                axisLine={false}
                tickLine={false}
                tickFormatter={(value: number) => compactNumber(value)}
              />
              <Tooltip
                cursor={{
                  stroke: "rgba(243,148,25,0.4)",
                  strokeWidth: 1,
                  strokeDasharray: "4 4",
                }}
                content={<ChartTooltip currency={currency} />}
              />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="#f39419"
                strokeWidth={2.5}
                fill="url(#dailyFill)"
                activeDot={{ r: 5, fill: "#f39419", stroke: "#fff", strokeWidth: 2 }}
                dot={{ r: 0 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
