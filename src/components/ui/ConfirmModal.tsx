"use client";

import { ReactNode } from "react";
import { Loader2, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";

export type ConfirmModalVariant = "destructive" | "default";

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  message?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmModalVariant;
  loading?: boolean;
  onConfirm: () => void;
}

export default function ConfirmModal({
  isOpen,
  onClose,
  title,
  message,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  variant = "destructive",
  loading = false,
  onConfirm,
}: ConfirmModalProps) {
  const isDestructive = variant === "destructive";

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      size="sm"
      showCloseButton
      closeOnBackdrop
      footer={(
        <div className="flex items-center justify-end gap-3">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            disabled={loading}
            className="text-xs px-4"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={isDestructive ? "outline" : "primary"}
            onClick={onConfirm}
            disabled={loading}
            className={`text-xs px-5 ${
              isDestructive
                ? "!border-rose-300 !text-rose-700 hover:!bg-rose-50 hover:!text-rose-600"
                : ""
            }`}
          >
            {loading ? (
              <span className="flex items-center gap-1.5">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {confirmLabel === "Delete" ? "Deleting..." : "Working..."}
              </span>
            ) : (
              <>
                {isDestructive && (
                  <Trash2 className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
                )}
                {confirmLabel}
              </>
            )}
          </Button>
        </div>
      )}
    >
      {message && (
        <p className="mb-2 text-sm text-brand-ink leading-relaxed">
          {message}
        </p>
      )}
    </Modal>
  );
}
