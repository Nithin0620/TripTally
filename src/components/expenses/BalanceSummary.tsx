"use client";

import { motion } from "framer-motion";
import NeuCard from "@/components/ui/NeuCard";
import { User } from "@/types";
import { DEFAULT_CURRENCY, formatAmount } from "@/utils/currency";

interface BalanceSummaryProps {
  settlement: any;
  currency?: string;
  currentUserId?: string;
}

export default function BalanceSummary({
  settlement,
  currency,
  currentUserId,
}: BalanceSummaryProps) {
  if (!settlement || !settlement.balances) {
    return null;
  }

  const balances = settlement.balances as Record<string, number>;
  const users = (settlement.users || []) as User[];
  const currencyCode = currency || settlement.currency || DEFAULT_CURRENCY;
  const totalExpensed =
    settlement.summary?.totalExpensed ?? settlement.totalExpensed ?? 0;

  const entries = Object.entries(balances)
    .map(([userId, balance]) => ({
      userId,
      balance,
      isCreditor: balance > 0,
      isDebtor: balance < 0,
      name: users.find(user => user.id === userId)?.name || "Member",
    }))
    .filter(entry => Math.abs(entry.balance) >= 0.01)
    .sort((a, b) => Math.abs(b.balance) - Math.abs(a.balance));

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
    >
      <NeuCard>
        <h3 className="mb-6 font-serif-display text-xl font-normal text-brand-ink">
          Balance Summary
        </h3>

        <div className="mb-6 rounded-2xl border border-brand-ink/8 bg-brand-bg-soft/70 p-4 shadow-neu-inset-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                Total Expenses
              </p>
              <p className="break-words text-2xl font-bold tabular-nums text-brand-orange">
                {formatAmount(totalExpensed, currencyCode)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-muted">
                Settlements Needed
              </p>
              <p className="text-2xl font-bold text-brand-ink">
                {settlement.settlements?.length || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="space-y-2">
          {entries.length === 0 ? (
            <p className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-3 text-sm font-semibold text-emerald-700">
              All balances are settled
            </p>
          ) : (
            entries.map((entry, index) => {
              const isCurrent = entry.userId === currentUserId;
              const label = isCurrent
                ? entry.isCreditor
                  ? "You get back"
                  : "You owe"
                : entry.isCreditor
                ? `${entry.name} is owed`
                : `${entry.name} owes`;

              return (
                <motion.div
                  key={entry.userId}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className={`rounded-xl border p-3 ${
                    entry.isCreditor
                      ? "border-emerald-500/20 bg-emerald-500/10"
                      : "border-brand-heart/20 bg-brand-heart/10"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="min-w-0 truncate text-sm font-medium text-brand-ink">
                      {label}
                    </p>
                    <p
                      className={`shrink-0 font-bold tabular-nums ${
                        entry.isCreditor ? "text-emerald-600" : "text-brand-heart"
                      }`}
                    >
                      {formatAmount(Math.abs(entry.balance), currencyCode)}
                    </p>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        <p className="mt-6 text-center text-xs text-brand-light">
          Balances include all expenses and recorded settlement payments
        </p>
      </NeuCard>
    </motion.div>
  );
}
