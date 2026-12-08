"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2, Receipt, Sparkles, Upload, X } from "lucide-react";
import { expensesApi } from "@/lib/api/expenses";
import { receiptsApi } from "@/lib/api/misc";
import { tripsApi } from "@/lib/api/trips";
import { useToast } from "@/hooks/useToast";
import { CURRENCIES, DEFAULT_CURRENCY, formatAmount } from "@/utils/currency";
import Button from "@/components/ui/Button";
import NeuInput from "@/components/ui/NeuInput";
import Modal from "@/components/ui/Modal";
import LoadingState from "@/components/ui/LoadingState";

interface AddExpenseModalProps {
  tripId: string;
  onClose: () => void;
  onExpenseAdded: () => void;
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
const errorClass = "mt-1 text-xs font-medium text-rose-600";

export default function AddExpenseModal({
  tripId,
  onClose,
  onExpenseAdded,
}: AddExpenseModalProps) {
  const { showToast } = useToast();

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [paidById, setPaidById] = useState("");
  const [splitType, setSplitType] = useState<SplitType>("equal");
  const [notes, setNotes] = useState("");
  const [category, setCategory] = useState("general");
  const [expenseDate, setExpenseDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [description, setDescription] = useState("");
  const [tags, setTags] = useState("");
  const [currency, setCurrency] = useState(DEFAULT_CURRENCY);

  const [tripMembers, setTripMembers] = useState<CurrentUser[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);

  const [percentages, setPercentages] = useState<Record<string, string>>({});
  const [customShares, setCustomShares] = useState<Record<string, string>>({});
  const [shareCounts, setShareCounts] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Receipt OCR state
  const receiptInputRef = useRef<HTMLInputElement | null>(null);
  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<string | null>(null);
  const [scanningReceipt, setScanningReceipt] = useState(false);
  const [ocrFilled, setOcrFilled] = useState<{
    merchant?: string | null;
    amount?: number | null;
    date?: string | null;
  } | null>(null);

  useEffect(() => {
    loadTripMembers();
  }, [tripId]);

  const loadTripMembers = async () => {
    try {
      const response = await tripsApi.getTrip(tripId);

      if (response.error || !response.data) {
        showToast("Failed to load trip members", "error");
        return;
      }

      setCurrency(response.data.trip?.currency || DEFAULT_CURRENCY);

      const members = response.data.members || [];
      const users: CurrentUser[] = members
        .map((m: any) => {
          const u = Array.isArray(m.user) ? m.user[0] : (m.user || (Array.isArray(m.users) ? m.users[0] : m.users));
          return u ? { id: u.id || m.user_id, name: u.name || u.email?.split("@")[0] || "Member", email: u.email || "" } : null;
        })
        .filter(Boolean) as CurrentUser[];
      users.sort((a, b) => (a.name || "").localeCompare(b.name || ""));

      setTripMembers(users);

      if (users.length > 0) {
        setPaidById(users[0].id);
        setSelectedMembers(users.map((u: CurrentUser) => u.id));

        const emptyPercentages: Record<string, string> = {};
        const emptyCustom: Record<string, string> = {};
        const emptyCounts: Record<string, string> = {};
        users.forEach((u: CurrentUser) => {
          emptyPercentages[u.id] = "";
          emptyCustom[u.id] = "";
          emptyCounts[u.id] = "1";
        });
        setPercentages(emptyPercentages);
        setCustomShares(emptyCustom);
        setShareCounts(emptyCounts);
      }
    } catch (error) {
      console.error("Error loading trip members:", error);
      showToast("Failed to load trip members", "error");
    } finally {
      setLoading(false);
    }
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!title.trim()) newErrors.title = "Title is required";
    if (!expenseDate) newErrors.expenseDate = "Expense date is required";
    if (!amount || parseFloat(amount) <= 0)
      newErrors.amount = "Amount must be greater than 0";
    if (!paidById) newErrors.paidById = "Payer must be selected";
    if (selectedMembers.length === 0)
      newErrors.selectedMembers = "Select at least one member";

    if (splitType === "percentage") {
      const total = selectedMembers.reduce((sum, id) => {
        return sum + (parseFloat(percentages[id] || "0") || 0);
      }, 0);
      if (Math.abs(total - 100) > 0.01) {
        newErrors.percentages = `Percentages must sum to 100% (current: ${total.toFixed(1)}%)`;
      }
    }

    if (splitType === "custom") {
      const total = selectedMembers.reduce((sum, id) => {
        return sum + (parseFloat(customShares[id] || "0") || 0);
      }, 0);
      if (Math.abs(total - parseFloat(amount)) > 0.01) {
        newErrors.customShares = `Amounts must sum to ${formatAmount(
          parseFloat(amount),
          currency
        )} (current: ${formatAmount(total, currency)})`;
      }
    }

    if (splitType === "shares") {
      const total = selectedMembers.reduce((sum, id) => {
        return sum + (parseFloat(shareCounts[id] || "0") || 0);
      }, 0);
      if (total <= 0) {
        newErrors.shareCounts = "At least one member must have a share count above 0";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      showToast("Please fix the errors below", "error");
      return;
    }

    try {
      setSubmitting(true);

      const percentagesObj =
        splitType === "percentage"
          ? Object.fromEntries(
              selectedMembers.map((id) => [
                id,
                parseFloat(percentages[id] || "0"),
              ])
            )
          : undefined;

      const customSharesObj =
        splitType === "custom"
          ? Object.fromEntries(
              selectedMembers.map((id) => [
                id,
                parseFloat(customShares[id] || "0"),
              ])
            )
          : undefined;

      const shareCountsObj =
        splitType === "shares"
          ? Object.fromEntries(
              selectedMembers.map((id) => [
                id,
                parseFloat(shareCounts[id] || "0"),
              ])
            )
          : undefined;

      const response = await expensesApi.createExpense({
        trip_id: tripId,
        title,
        amount: parseFloat(amount),
        paid_by: paidById,
        split_type: splitType,
        involved_members: selectedMembers,
        percentages: percentagesObj,
        custom_shares: customSharesObj,
        share_counts: shareCountsObj,
        notes: notes || undefined,
        category,
        expense_date: expenseDate,
        description: description.trim() || undefined,
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        currency,
      });

      if (response.error) {
        showToast(response.error, "error");
        return;
      }

      const createdExpenseId = (response.data as { expense?: { id?: string } })?.expense?.id;
      if (receiptFile && createdExpenseId) {
        const uploadRes = await receiptsApi.uploadReceipt(createdExpenseId, tripId, receiptFile);
        if (uploadRes.error) {
          showToast("Expense saved, but receipt upload failed", "info");
        }
      }

      showToast("Expense created successfully", "success");
      onExpenseAdded();
    } finally {
      setSubmitting(false);
    }
  };

  const handleReceiptScan = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      showToast("Please upload an image file (JPEG, PNG, WebP)", "error");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast("Receipt image must be 5 MB or smaller", "error");
      return;
    }

    if (receiptPreview) {
      URL.revokeObjectURL(receiptPreview);
    }
    const previewUrl = URL.createObjectURL(file);
    setReceiptFile(file);
    setReceiptPreview(previewUrl);
    setScanningReceipt(true);
    setOcrFilled(null);

    try {
      let res: {
        error?: string;
        data?: {
          success: boolean;
          merchant: string | null;
          amount: number | null;
          date: string | null;
          text: string;
        };
      };

      if (typeof receiptsApi?.scanReceipt === "function") {
        res = await receiptsApi.scanReceipt(file);
      } else {
        const formData = new FormData();
        formData.append("file", file);
        const response = await fetch("/api/receipts/scan", {
          method: "POST",
          body: formData,
          credentials: "include",
        });
        const data = await response.json();
        res = response.ok
          ? { data }
          : { error: data?.error || "Receipt scan failed" };
      }

      if (res.error || !res.data) {
        showToast(res.error || "Could not scan receipt", "error");
        return;
      }

      const { merchant, amount: scannedAmount, date, text } = res.data;
      if (merchant) setTitle(merchant);
      if (scannedAmount && scannedAmount > 0) setAmount(String(scannedAmount));
      if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
        setExpenseDate(date);
      }
      if (text && !description.trim()) {
        setDescription(text.slice(0, 300));
      }

      setOcrFilled({ merchant, amount: scannedAmount, date });

      if (merchant || scannedAmount) {
        showToast("Receipt scanned — details auto-filled!", "success");
      } else {
        showToast("Receipt attached, but no total/merchant was detected", "info");
      }
    } finally {
      setScanningReceipt(false);
    }
  };

  const clearReceipt = () => {
    if (receiptPreview) URL.revokeObjectURL(receiptPreview);
    setReceiptFile(null);
    setReceiptPreview(null);
    setOcrFilled(null);
    if (receiptInputRef.current) receiptInputRef.current.value = "";
  };

  const toggleMember = (memberId: string) => {
    setSelectedMembers((prev) =>
      prev.includes(memberId)
        ? prev.filter((id) => id !== memberId)
        : [...prev, memberId]
    );
  };

  const getMemberName = (id: string) => {
    return tripMembers.find((m) => m.id === id)?.name || "Unknown";
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Add New Expense"
      subtitle="Record a shared cost and choose how it should be split."
      size="lg"
    >
      {loading ? (
        <LoadingState variant="inline" text="Loading trip members..." />
      ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* AI Receipt OCR Scanner */}
          <div className="rounded-2xl border border-dashed border-brand-orange/35 bg-brand-orange/5 p-4">
            <input
              ref={receiptInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleReceiptScan(file);
              }}
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-orange/15 text-brand-accent-hover">
                  {scanningReceipt ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Receipt className="h-5 w-5" />
                  )}
                </div>
                <div>
                  <p className="flex items-center gap-1.5 text-sm font-bold text-brand-ink">
                    <span>Scan Receipt with AI OCR</span>
                    <Sparkles className="h-3.5 w-3.5 text-brand-orange" />
                  </p>
                  <p className="text-xs text-brand-muted">
                    {scanningReceipt
                      ? "Extracting merchant, amount, and date..."
                      : "Upload a receipt photo to auto-fill title, amount, and date."}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {receiptFile && (
                  <button
                    type="button"
                    onClick={clearReceipt}
                    className="inline-flex items-center gap-1 rounded-xl border border-brand-ink/15 bg-white px-2.5 py-1.5 text-xs font-semibold text-brand-muted hover:text-brand-ink"
                  >
                    <X className="h-3.5 w-3.5" />
                    Remove
                  </button>
                )}
                <button
                  type="button"
                  disabled={scanningReceipt}
                  onClick={() => receiptInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-ink px-3.5 py-2 text-xs font-bold text-white transition hover:bg-brand-orange disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  <span>{receiptFile ? "Rescan" : "Upload Receipt"}</span>
                </button>
              </div>
            </div>

            {receiptPreview && (
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-brand-ink/10 bg-white p-2.5">
                <img
                  src={receiptPreview}
                  alt="Receipt preview"
                  className="h-12 w-12 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1 text-xs">
                  <p className="truncate font-bold text-brand-ink">{receiptFile?.name}</p>
                  {ocrFilled ? (
                    <p className="text-brand-emerald font-semibold">
                      Auto-filled: {[ocrFilled.merchant, ocrFilled.amount ? `${ocrFilled.amount}` : null, ocrFilled.date].filter(Boolean).join(" · ") || "Attached"}
                    </p>
                  ) : (
                    <p className="text-brand-muted">
                      {scanningReceipt ? "Scanning..." : "Attached to expense"}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Basic Info */}
          <div className="space-y-4">
            <h3 className="font-serif-display text-lg font-normal text-brand-ink">
              Expense Details
            </h3>

            <div>
              <NeuInput
                label="Title *"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Dinner, Hotel, Transport"
              />
              {errors.title && <p className={errorClass}>{errors.title}</p>}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <NeuInput
                  label="Amount *"
                  type="number"
                  step="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                />
                {errors.amount && <p className={errorClass}>{errors.amount}</p>}
              </div>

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
              <div>
                <NeuInput
                  label="Expense Date *"
                  type="date"
                  value={expenseDate}
                  onChange={(e) => setExpenseDate(e.target.value)}
                />
                {errors.expenseDate && (
                  <p className={errorClass}>{errors.expenseDate}</p>
                )}
              </div>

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
                placeholder="Add any notes about this expense..."
                rows={2}
                className={`${fieldClass} resize-none`}
              />
            </div>
          </div>

          {/* Who Paid */}
          <div>
            <label className={labelClass}>Who Paid? *</label>
            <select
              value={paidById}
              onChange={(e) => setPaidById(e.target.value)}
              className={fieldClass}
            >
              <option value="">Select person</option>
              {tripMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
            {errors.paidById && <p className={errorClass}>{errors.paidById}</p>}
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
            <label className={labelClass}>Split Among *</label>
            <div className="space-y-2">
              {tripMembers.map((member) => (
                <label
                  key={member.id}
                  className="flex items-center gap-3 rounded-xl border border-brand-ink/10 bg-brand-bg-soft/50 p-3 cursor-pointer transition-colors hover:bg-brand-bg-soft"
                >
                  <input
                    type="checkbox"
                    checked={selectedMembers.includes(member.id)}
                    onChange={() => toggleMember(member.id)}
                    className="h-4 w-4 rounded accent-brand-orange cursor-pointer"
                  />
                  <span className="text-sm font-medium text-brand-ink">
                    {member.name}
                  </span>
                </label>
              ))}
            </div>
            {errors.selectedMembers && (
              <p className={errorClass}>{errors.selectedMembers}</p>
            )}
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
                {selectedMembers.map((memberId) => (
                  <div key={memberId} className="flex items-center gap-3">
                    <span className="flex-1 truncate text-sm text-brand-ink">
                      {getMemberName(memberId)}
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        max="100"
                        value={percentages[memberId]}
                        onChange={(e) =>
                          setPercentages({
                            ...percentages,
                            [memberId]: e.target.value,
                          })
                        }
                        placeholder="0"
                        className="w-20 rounded-lg border border-brand-ink/15 bg-white px-2 py-2 text-right text-sm text-brand-ink outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
                      />
                      <span className="text-brand-muted">%</span>
                    </div>
                  </div>
                ))}
                {errors.percentages && (
                  <p className={errorClass}>{errors.percentages}</p>
                )}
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
                {selectedMembers.map((memberId) => (
                  <div key={memberId} className="flex items-center gap-3">
                    <span className="flex-1 truncate text-sm text-brand-ink">
                      {getMemberName(memberId)}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-brand-muted">
                        {CURRENCIES.find((option) => option.code === currency)?.symbol || currency}
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        min="0"
                        value={customShares[memberId]}
                        onChange={(e) =>
                          setCustomShares({
                            ...customShares,
                            [memberId]: e.target.value,
                          })
                        }
                        placeholder="0.00"
                        className="w-24 rounded-lg border border-brand-ink/15 bg-white px-2 py-2 text-right text-sm text-brand-ink outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
                      />
                    </div>
                  </div>
                ))}
                {errors.customShares && (
                  <p className={errorClass}>{errors.customShares}</p>
                )}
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
                {selectedMembers.map((memberId) => (
                  <div key={memberId} className="flex items-center gap-3">
                    <span className="flex-1 truncate text-sm text-brand-ink">
                      {getMemberName(memberId)}
                    </span>
                    <input
                      type="number"
                      step="1"
                      min="0"
                      value={shareCounts[memberId]}
                      onChange={(e) =>
                        setShareCounts({
                          ...shareCounts,
                          [memberId]: e.target.value,
                        })
                      }
                      placeholder="1"
                      className="w-24 rounded-lg border border-brand-ink/15 bg-white px-2 py-2 text-right text-sm text-brand-ink outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
                    />
                  </div>
                ))}
                {errors.shareCounts && (
                  <p className={errorClass}>{errors.shareCounts}</p>
                )}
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
              {submitting ? "Creating..." : "Create Expense"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
