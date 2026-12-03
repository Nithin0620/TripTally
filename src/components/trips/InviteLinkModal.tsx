"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Loader2, Share2 } from "lucide-react";
import { apiClient } from "@/lib/api";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";

interface InviteLinkModalProps {
  tripId: string;
  tripTitle: string;
  onClose: () => void;
  showToast: (message: string, type: "success" | "error" | "info") => void;
}

interface InviteLinkResponse {
  inviteLink: string;
  inviteId: string;
  expiresAt: string;
}

export default function InviteLinkModal({
  tripId,
  tripTitle,
  onClose,
  showToast,
}: InviteLinkModalProps) {
  const [inviteLink, setInviteLink] = useState("");
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;

    apiClient
      .post<InviteLinkResponse>(`/api/trips/${tripId}/invite-link`)
      .then((response) => {
        if (!active) return;
        if (response.error || !response.data?.inviteLink) {
          showToast(response.error || "Failed to create invite link", "error");
          return;
        }
        setInviteLink(response.data.inviteLink);
        setExpiresAt(response.data.expiresAt);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [tripId, showToast]);

  const handleCopy = async () => {
    if (!inviteLink) return;

    try {
      await navigator.clipboard.writeText(inviteLink);
    } catch {
      const helper = document.createElement("textarea");
      helper.value = inviteLink;
      document.body.appendChild(helper);
      helper.select();
      document.execCommand("copy");
      document.body.removeChild(helper);
    }

    setCopied(true);
    showToast("Invite link copied to clipboard", "success");
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    const share = (navigator as any).share;
    if (!share || !inviteLink) {
      await handleCopy();
      return;
    }

    try {
      await share({ title: tripTitle, text: `Join me on "${tripTitle}" in TripTally`, url: inviteLink });
    } catch {
      await handleCopy();
    }
  };

  return (
    <Modal
      isOpen={true}
      onClose={onClose}
      title="Invite to this trip"
      subtitle="Anyone with the link can join"
      size="sm"
    >
      <label className="mb-1.5 block text-xs font-semibold text-brand-muted">
        Shareable invite link
      </label>
      <div className="flex items-center gap-2 rounded-xl border border-brand-ink/15 bg-brand-bg-soft p-1.5">
        <input
          readOnly
          value={loading ? "Creating your invite link..." : inviteLink}
          onFocus={(event) => event.target.select()}
          className="min-w-0 flex-1 bg-transparent px-2 text-xs font-medium text-brand-ink outline-none"
        />
        <Button
          type="button"
          variant="primary"
          onClick={() => void handleCopy()}
          disabled={loading || !inviteLink}
          className="shrink-0 px-3 py-2 text-xs gap-1.5"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : copied ? (
            <Check className="h-3.5 w-3.5" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
          <span>{copied ? "Copied" : "Copy"}</span>
        </Button>
      </div>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-[11px] text-brand-muted">
          {expiresAt
            ? `Link expires ${new Date(expiresAt).toLocaleDateString()}`
            : "Link stays active for 7 days"}
        </p>
        <button
          type="button"
          onClick={() => void handleShare()}
          disabled={loading || !inviteLink}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-orange transition-colors hover:text-brand-accent-hover disabled:opacity-40"
        >
          <Share2 className="h-3.5 w-3.5" />
          <span>Share</span>
        </button>
      </div>
    </Modal>
  );
}
