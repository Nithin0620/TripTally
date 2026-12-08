"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { expensesApi } from "@/lib/api/expenses";
import { useToast } from "@/hooks/useToast";
import ConfirmModal from "@/components/ui/ConfirmModal";
import NeuCard from "@/components/ui/NeuCard";
import ReceiptUpload from "@/components/expenses/ReceiptUpload";
import { convertAmount, DEFAULT_CURRENCY, formatAmount } from "@/utils/currency";
import { getCategoryMeta } from "@/lib/expenseCategories";
import { ChevronDown } from "lucide-react";

interface ExpenseCardProps {
  expense: any;
  index: number;
  onUpdate?: () => void;
  onEdit?: (expense: any) => void;
  baseCurrency?: string;
}

export default function ExpenseCard({
  expense,
  index,
  onUpdate,
  onEdit,
  baseCurrency,
}: ExpenseCardProps) {
  const { showToast } = useToast();
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  const currencyCode = expense.currency || baseCurrency || DEFAULT_CURRENCY;
  const categoryMeta = getCategoryMeta(expense.category);
  const convertedAmount =
    baseCurrency && baseCurrency !== currencyCode
      ? convertAmount(expense.amount, currencyCode, expense.exchange_rate, baseCurrency)
      : null;

  const handleDelete = () => {
    setShowDeleteModal(true);
  };

  const handleConfirmDelete = async () => {
    try {
      setIsDeleting(true);
      const { error } = await expensesApi.deleteExpense(expense.id, expense.trip_id);
      if (error) {
        showToast(error, "error");
      } else {
        showToast("Expense deleted successfully", "success");
        onUpdate?.();
      }
    } finally {
      setIsDeleting(false);
      setShowDeleteModal(false);
    }
  };

  const formatCurrency = (amount: number) => formatAmount(amount, currencyCode);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
    >
      <NeuCard className="!p-0 overflow-hidden">
        <div
          className="cursor-pointer p-5 sm:p-6"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-start gap-3 sm:gap-4">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
              style={{ backgroundColor: categoryMeta.tint, color: categoryMeta.color }}
            >
              <categoryMeta.Icon className="h-5 w-5" />
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1">
                <div className="mb-1 flex flex-wrap items-center gap-2">
                  <h3 className="break-words text-lg font-bold text-brand-ink sm:text-xl">
                    {expense.title}
                  </h3>
                  <span
                    className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
                    style={{ backgroundColor: categoryMeta.tint, color: categoryMeta.color }}
                  >
                    {categoryMeta.label}
                  </span>
                </div>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-brand-muted sm:text-sm">
                  <span className="truncate">
                    Paid by{" "}
                    {expense.paidByUser?.name ||
                      expense.users?.name ||
                      expense.user?.name ||
                      "Unknown"}
                  </span>
                  <span className="text-brand-light">•</span>
                  <span>{formatDate(expense.expense_date || expense.created_at)}</span>
                </p>
              </div>
              <div className="shrink-0 sm:text-right">
                <p className="break-words text-2xl font-bold tabular-nums text-brand-orange sm:text-3xl">
                  {formatCurrency(expense.amount)}
                </p>
                {convertedAmount !== null && (
                  <p className="mt-0.5 text-xs font-semibold tabular-nums text-brand-muted">
                    ≈ {formatAmount(convertedAmount, baseCurrency!)}
                  </p>
                )}
                <p className="mt-1 text-xs capitalize text-brand-muted">
                  {expense.split_type} split
                </p>
              </div>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 border-t border-brand-ink/8 pt-4">
            <div className="min-w-0">
              <p className="mb-1 text-xs text-brand-light">Amount Paid</p>
              <p className="truncate font-semibold tabular-nums text-brand-ink">
                {formatCurrency(expense.amount)}
              </p>
            </div>
            <div className="min-w-0">
              <p className="mb-1 text-xs text-brand-light">Split Among</p>
              <p className="font-semibold text-brand-ink">
                {expense.expense_shares?.length || expense.shares?.length || 0} people
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center gap-1.5 text-xs font-semibold text-brand-orange">
            <span>{isExpanded ? "Hide Details" : "View Details"}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-300 ${
                isExpanded ? "rotate-180" : ""
              }`}
            />
          </div>
        </div>

        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden border-t border-brand-ink/8 bg-brand-bg-soft/40"
            >
              <div className="space-y-4 p-5 sm:p-6">
                {expense.description && (
                  <div>
                    <p className="mb-2 text-sm text-brand-muted">Description</p>
                    <div className="rounded-xl border border-brand-ink/8 bg-white/70 p-3">
                      <p className="break-words text-sm text-brand-ink">{expense.description}</p>
                    </div>
                  </div>
                )}

                {Array.isArray(expense.tags) && expense.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {expense.tags.map((tag: string) => (
                      <span
                        key={tag}
                        className="max-w-full truncate rounded-full bg-brand-bg-mid px-2.5 py-1 text-xs font-semibold text-brand-ink"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {expense.notes && (
                  <div>
                    <p className="mb-2 text-sm text-brand-muted">Notes</p>
                    <div className="rounded-xl border border-brand-ink/8 bg-white/70 p-3">
                      <p className="break-words text-sm text-brand-ink">{expense.notes}</p>
                    </div>
                  </div>
                )}

                <div>
                  <p className="mb-3 text-sm font-semibold text-brand-muted">
                    Share Breakdown
                  </p>
                  <div className="space-y-2">
                    {(expense.expense_shares || expense.shares || []).map(
                      (share: any, idx: number) => (
                        <motion.div
                          key={share.id || `${share.user_id}-${idx}`}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className="flex items-center justify-between gap-3 rounded-xl border border-brand-ink/8 bg-white/70 p-3"
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium text-brand-ink">
                              {share.users?.name || share.user?.name || "Unknown User"}
                            </p>
                            <p className="truncate text-xs text-brand-light">
                              {share.users?.email || share.user?.email || "N/A"}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="font-bold tabular-nums text-brand-orange">
                              {formatCurrency(share.share_amount ?? share.amount)}
                            </p>
                            <p className="text-xs text-brand-light">
                              {expense.amount
                                ? (
                                    ((share.share_amount ?? share.amount) / expense.amount) *
                                    100
                                  ).toFixed(0)
                                : "0"}
                              %
                            </p>
                          </div>
                        </motion.div>
                      )
                    )}
                  </div>
                </div>

                <div>
                  <p className="mb-3 text-sm font-semibold text-brand-muted">Receipts</p>
                  <ReceiptUpload
                    expenseId={expense.id}
                    tripId={expense.trip_id}
                    receipts={expense.receipts || []}
                    showToast={showToast}
                    onUploaded={() => onUpdate?.()}
                    onDeleted={() => onUpdate?.()}
                  />
                </div>

                <div className="flex flex-col gap-2 border-t border-brand-ink/8 pt-4 sm:flex-row">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onEdit?.(expense);
                    }}
                    className="flex-1 rounded-xl bg-brand-orange/10 px-4 py-2 text-sm font-semibold text-brand-orange transition-colors hover:bg-brand-orange/20"
                  >
                    Edit
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDelete();
                    }}
                    disabled={isDeleting}
                    className="flex-1 rounded-xl bg-brand-heart/10 px-4 py-2 text-sm font-semibold text-brand-heart transition-colors hover:bg-brand-heart/20 disabled:opacity-50"
                  >
                    {isDeleting ? "Deleting..." : "Delete"}
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsExpanded(false);
                    }}
                    className="flex-1 rounded-xl border border-brand-ink/10 bg-white/70 px-4 py-2 text-sm font-semibold text-brand-ink transition-colors hover:bg-brand-bg-soft"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </NeuCard>

      <ConfirmModal
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Expense"
        message="Are you sure you want to delete this expense?"
        confirmLabel="Delete"
        variant="destructive"
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </motion.div>
  );
}
