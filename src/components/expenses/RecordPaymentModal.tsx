"use client";

import { useState } from "react";
import { settlementApi } from "@/lib/api/misc";
import Button from "@/components/ui/Button";
import NeuInput from "@/components/ui/NeuInput";
import Modal from "@/components/ui/Modal";
import { DollarSign, CreditCard, Banknote, Smartphone } from "lucide-react";

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  tripId: string;
  currency: string;
  defaultFromUserId?: string;
  defaultToUserId?: string;
  defaultAmount?: number;
  members: any[];
  onPaymentRecorded: () => void;
  showToast: (message: string, type: "success" | "error" | "info") => void;
}

const fieldClass =
  "w-full rounded-xl border border-brand-ink/15 bg-white px-3.5 py-2.5 text-sm font-medium text-brand-ink placeholder:text-brand-light transition-all duration-150 outline-none focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20";
const labelClass =
  "mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-muted";

export default function RecordPaymentModal({
  isOpen,
  onClose,
  tripId,
  currency,
  defaultFromUserId,
  defaultToUserId,
  defaultAmount,
  members,
  onPaymentRecorded,
  showToast,
}: RecordPaymentModalProps) {
  const [fromUserId, setFromUserId] = useState(defaultFromUserId || (members[0]?.user?.id || ""));
  const [toUserId, setToUserId] = useState(defaultToUserId || (members[1]?.user?.id || ""));
  const [amount, setAmount] = useState(defaultAmount ? String(defaultAmount) : "");
  const [paymentMethod, setPaymentMethod] = useState("upi");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsedAmount = parseFloat(amount);
    if (!parsedAmount || parsedAmount <= 0) {
      showToast("Please enter a valid payment amount", "error");
      return;
    }

    if (fromUserId === toUserId) {
      showToast("Payer and receiver cannot be the same person", "error");
      return;
    }

    try {
      setSubmitting(true);
      const res = await settlementApi.recordPayment(tripId, {
        from_user_id: fromUserId,
        to_user_id: toUserId,
        amount: parsedAmount,
        currency,
        payment_method: paymentMethod,
        notes: notes.trim(),
      });

      if (res.error) {
        showToast(res.error, "error");
        return;
      }

      showToast("Payment recorded successfully! Balances updated.", "success");
      onPaymentRecorded();
      onClose();
    } catch {
      showToast("Failed to record payment", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const paymentMethods = [
    { id: "upi", label: "UPI / GPay", icon: Smartphone },
    { id: "cash", label: "Cash", icon: Banknote },
    { id: "bank_transfer", label: "Bank Transfer", icon: CreditCard },
    { id: "other", label: "Other", icon: DollarSign },
  ];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Record Settle Up Payment"
      subtitle="Log a payment made between group members."
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Payer and Receiver Row */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Who Paid?</label>
            <select
              value={fromUserId}
              onChange={(e) => setFromUserId(e.target.value)}
              className={fieldClass}
            >
              {members.map((m) => {
                const u = m.user || m;
                return (
                  <option key={u.id} value={u.id}>
                    {u.name || u.email}
                  </option>
                );
              })}
            </select>
          </div>

          <div>
            <label className={labelClass}>Paid To?</label>
            <select
              value={toUserId}
              onChange={(e) => setToUserId(e.target.value)}
              className={fieldClass}
            >
              {members.map((m) => {
                const u = m.user || m;
                return (
                  <option key={u.id} value={u.id}>
                    {u.name || u.email}
                  </option>
                );
              })}
            </select>
          </div>
        </div>

        {/* Amount */}
        <div>
          <label className={labelClass}>Amount ({currency})</label>
          <NeuInput
            type="number"
            step="0.01"
            min="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>

        {/* Payment Method Selector */}
        <div>
          <label className={labelClass}>Payment Method</label>
          <div className="grid grid-cols-2 gap-2">
            {paymentMethods.map((pm) => {
              const Icon = pm.icon;
              const isSelected = paymentMethod === pm.id;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setPaymentMethod(pm.id)}
                  className={`flex items-center gap-2 rounded-xl border p-2.5 text-xs font-semibold transition-all ${
                    isSelected
                      ? "border-brand-orange bg-brand-orange/10 text-brand-ink shadow-neu-sm"
                      : "border-brand-ink/10 bg-brand-bg-soft/60 text-brand-muted hover:bg-brand-bg-soft"
                  }`}
                >
                  <Icon className={`h-3.5 w-3.5 shrink-0 ${isSelected ? "text-brand-orange" : ""}`} />
                  <span className="truncate">{pm.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Notes */}
        <div>
          <label className={labelClass}>Note / Reference (Optional)</label>
          <input
            type="text"
            placeholder="e.g. UPI Ref #893247"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className={fieldClass}
          />
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-brand-ink/8 pt-3 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? "Recording..." : "Record Payment"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
