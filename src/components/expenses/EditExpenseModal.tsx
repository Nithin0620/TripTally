"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { expensesApi } from "@/lib/api/expenses";
import { tripsApi } from "@/lib/api/trips";
import { CURRENCIES, DEFAULT_CURRENCY } from "@/utils/currency";
import Button from "@/components/ui/Button";
import NeuInput from "@/components/ui/NeuInput";
import Modal from "@/components/ui/Modal";
import LoadingState from "@/components/ui/LoadingState";

interface EditExpenseModalProps {
  expense: any;
  tripId: string;
  onClose: () => void;
  onSuccess: () => void;
  showToast: (message: string, type: "success" | "error" | "info") => void;
}

type SplitType = "equal" | "percentage" | "custom" | "shares";

interface CurrentUser {
  id: string;
  name: string;
  email: string;
}

const fieldClass =
  "w-full rounded-xl border border-brand-ink/15 bg-white px-3.5 py-2.5 text-sm font-medium text-brand-ink placeholder:text-brand-light transition-all duration-150 outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20";
const labelClass =
  "mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-muted";

export default function EditExpenseModal({
  expense,
  tripId,
  onClose,
  onSuccess,
  showToast,
}: EditExpenseModalProps) {
  const [title, setTitle] = useState(expense.title);
  const [amount, setAmount] = useState(String(expense.amount));
  const [category, setCategory] = useState(expense.category || "general");
  const [notes, setNotes] = useState(expense.notes || "");
  const [expenseDate, setExpenseDate] = useState(
    expense.expense_date
      ? String(expense.expense_date).split("T")[0]
      : String(expense.created_at || new Date().toISOString()).split("T")[0]
  );
  const [description, setDescription] = useState(expense.description || "");
  const [tags, setTags] = useState<string>(
    Array.isArray(expense.tags) ? expense.tags.join(", ") : ""
  );
  const [currency, setCurrency] = useState(expense.currency || DEFAULT_CURRENCY);
  const [paidById, setPaidById] = useState(expense.paid_by || "");
  const [splitType, setSplitType] = useState<SplitType>(expense.split_type || "equal");
  const [tripMembers, setTripMembers] = useState<any[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [percentages, setPercentages] = useState<Record<string, string>>({});
  const [customShares, setCustomShares] = useState<Record<string, string>>({});
  const [shareCounts, setShareCounts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadTripMembers();
  }, [tripId]);

  const loadTripMembers = async () => {
    try {
      const response = await tripsApi.getTrip(tripId);

      if (response.error || !response.data) return;

      if (!expense.currency && response.data.trip?.currency) {
        setCurrency(response.data.trip.currency);
      }

      const members = response.data.members || [];
      const users = members
        .map((m: any) => {
          const u = Array.isArray(m.user) ? m.user[0] : (m.user || (Array.isArray(m.users) ? m.users[0] : m.users));
          return u ? { id: u.id || m.user_id, name: u.name || u.email?.split("@")[0] || "Member", email: u.email || "" } : null;
        })
        .filter(Boolean) as CurrentUser[];
      users.sort((a, b) => (a.name || "").localeCompare(b.name || ""));

      setTripMembers(users);

      // Pre-select members from existing expense shares
      const existingShares = expense.expense_shares || [];
      const memberIds = existingShares.length > 0
        ? existingShares.map((s: any) => s.user_id)
        : users.map((u: any) => u.id);

      setSelectedMembers(memberIds);

      const pctMap: Record<string, string> = {};
      const customMap: Record<string, string> = {};
      const countsMap: Record<string, string> = {};
      users.forEach((u: any) => {
        const share = existingShares.find((s: any) => s.user_id === u.id);
        pctMap[u.id] = share ? String(((share.share_amount / expense.amount) * 100).toFixed(1)) : "";
        customMap[u.id] = share ? String(share.share_amount) : "";
        countsMap[u.id] = share ? String(share.share_amount || 1) : "1";
      });
      setPercentages(pctMap);
      setCustomShares(customMap);
      setShareCounts(countsMap);
    } catch (err) {
      console.error("Error loading members:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const percentagesObj =
      splitType === "percentage"
        ? Object.fromEntries(
            selectedMembers.map((id) => [id, parseFloat(percentages[id] || "0")])
          )
        : undefined;

    const customSharesObj =
      splitType === "custom"
        ? Object.fromEntries(
            selectedMembers.map((id) => [id, parseFloat(customShares[id] || "0")])
          )
        : undefined;

    const shareCountsObj =
      splitType === "shares"
        ? Object.fromEntries(
            selectedMembers.map((id) => [id, parseFloat(shareCounts[id] || "0")])
          )
        : undefined;

    const { error } = await expensesApi.updateExpense({
      id: expense.id,
      trip_id: tripId,
      title,
      amount: parseFloat(amount),
      paid_by: paidById,
      split_type: splitType,
      category,
      notes: notes || undefined,
      expense_date: expenseDate,
      description: description.trim() || undefined,
      tags: tags
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean),
      currency,
      involved_members: selectedMembers,
      percentages: percentagesObj,
      custom_shares: customSharesObj,
      share_counts: shareCountsObj,
    });

    setSubmitting(false);

    if (error) {
      showToast(error, "error");
    } else {
      showToast("Expense updated!", "success");
      onSuccess();
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Edit Expense"
      subtitle="Adjust the amount, payer, or split for this shared cost."
      size="lg"
    >
      {loading ? (
        <LoadingState variant="inline" text="Loading trip members..." />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <div className="space-y-4">
            <h3 className="font-serif-display text-lg font-normal text-brand-ink">
              Expense Details
            </h3>
            <NeuInput
              label="Title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              placeholder="e.g., Dinner, Hotel, Transport"
            />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <NeuInput
                label="Amount"
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                placeholder="0.00"
              />
              <div>
                <label className={labelClass}>Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className={fieldClass}
                >
                  <option value="general">General</option>
                  <option value="food">Food</option>
                  <option value="accommodation">Accommodation</option>
                  <option value="transport">Transport</option>
                  <option value="activities">Activities</option>
                  <option value="shopping">Shopping</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <NeuInput
                label="Expense Date"
                type="date"
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
              />
              <div>
                <label className={labelClass}>Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className={fieldClass}
                >
                  {CURRENCIES.map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.symbol} {option.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className={labelClass}>Description</label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short details about this expense"
                className={fieldClass}
              />
            </div>
            <div>
              <label className={labelClass}>Tags (comma separated)</label>
              <input
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="e.g. dinner, tips, shared"
                className={fieldClass}
              />
            </div>
            <div>
              <label className={labelClass}>Notes</label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className={`${fieldClass} resize-none`}
                placeholder="Optional notes"
              />
            </div>
          </div>

          {/* Who Paid */}
          <div>
            <label className={labelClass}>Who Paid?</label>
            <select
              value={paidById}
              onChange={(e) => setPaidById(e.target.value)}
              className={fieldClass}
            >
              {tripMembers.map((m: any) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          {/* Split Type */}
          <div>
            <label className={labelClass}>Split Type</label>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {(["equal", "percentage", "custom", "shares"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSplitType(type)}
                  className={`rounded-xl px-3 py-2.5 text-xs font-semibold transition-all duration-200 ${
                    splitType === type
                      ? "bg-brand-ink text-white shadow-neu-sm"
                      : "border border-brand-ink/12 bg-white text-brand-muted hover:bg-brand-bg-soft hover:text-brand-ink"
                  }`}
                >
                  {type === "equal" && "= Equal"}
                  {type === "percentage" && "% Percentage"}
                  {type === "custom" && "Amounts"}
                  {type === "shares" && "# Shares"}
                </button>
              ))}
            </div>
          </div>

          {/* Members Selection */}
          <div>
            <label className={labelClass}>Split Among</label>
            <div className="space-y-2">
              {tripMembers.map((member: any) => (
                <label
                  key={member.id}
                  className="flex items-center gap-3 rounded-xl border border-brand-ink/10 bg-brand-bg-soft/50 p-3 cursor-pointer transition-colors hover:bg-brand-bg-soft"
                >
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(member.id)}
                    onChange={() =>
                      setSelectedMembers((prev) =>
                        prev.includes(member.id)
                          ? prev.filter((id) => id !== member.id)
                          : [...prev, member.id]
                      )
                    }
                    className="h-4 w-4 rounded accent-brand-orange cursor-pointer"
                  />
                  <span className="text-sm font-medium text-brand-ink">
                    {member.name}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Split Details */}
          <AnimatePresence>
            {splitType === "percentage" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-3 overflow-hidden"
              >
                <p className="text-xs font-semibold text-brand-muted">
                  Enter percentage for each member:
                </p>
                {selectedMembers.map((memberId) => {
                  const member = tripMembers.find((m: any) => m.id === memberId);
                  return (
                    <div key={memberId} className="flex items-center gap-3">
                      <span className="flex-1 truncate text-sm text-brand-ink">
                        {member?.name || "Unknown"}
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          value={percentages[memberId] || ""}
                          onChange={(e) =>
                            setPercentages({ ...percentages, [memberId]: e.target.value })
                          }
                          className="w-20 rounded-lg border border-brand-ink/15 bg-white px-2 py-2 text-right text-sm text-brand-ink outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
                        />
                        <span className="text-brand-muted">%</span>
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            )}

            {splitType === "custom" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-3 overflow-hidden"
              >
                <p className="text-xs font-semibold text-brand-muted">
                  Enter amount for each member:
                </p>
                {selectedMembers.map((memberId) => {
                  const member = tripMembers.find((m: any) => m.id === memberId);
                  return (
                    <div key={memberId} className="flex items-center gap-3">
                      <span className="flex-1 truncate text-sm text-brand-ink">
                        {member?.name || "Unknown"}
                      </span>
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={customShares[memberId] || ""}
                          onChange={(e) =>
                            setCustomShares({ ...customShares, [memberId]: e.target.value })
                          }
                          className="w-24 rounded-lg border border-brand-ink/15 bg-white px-2 py-2 text-right text-sm text-brand-ink outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
                        />
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            )}

            {splitType === "shares" && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-3 overflow-hidden"
              >
                <p className="text-xs font-semibold text-brand-muted">
                  Assign a number of shares for each member:
                </p>
                {selectedMembers.map((memberId) => {
                  const member = tripMembers.find((m: any) => m.id === memberId);
                  return (
                    <div key={memberId} className="flex items-center gap-3">
                      <span className="flex-1 truncate text-sm text-brand-ink">
                        {member?.name || "Unknown"}
                      </span>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        value={shareCounts[memberId] || ""}
                        onChange={(e) =>
                          setShareCounts({ ...shareCounts, [memberId]: e.target.value })
                        }
                        className="w-24 rounded-lg border border-brand-ink/15 bg-white px-2 py-2 text-right text-sm text-brand-ink outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
                      />
                    </div>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Buttons */}
          <div className="flex flex-col-reverse gap-3 border-t border-brand-ink/8 pt-4 sm:flex-row">
            <Button
              type="button"
              variant="secondary"
              onClick={onClose}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              className="flex-1"
              disabled={submitting}
            >
              {submitting ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
