"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/useToast";
import { getAuthToken } from "@/lib/jwt";
import NeuCard from "@/components/ui/NeuCard";
import NeuInput from "@/components/ui/NeuInput";
import Button from "@/components/ui/Button";

interface InviteSectionProps {
  tripId: string;
  onInviteSent?: () => void;
}

export default function InviteSection({ tripId, onInviteSent }: InviteSectionProps) {
  const { showToast } = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sentEmails, setSentEmails] = useState<string[]>([]);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email.trim()) {
      showToast("Please enter an email address", "error");
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      showToast("Invalid email format", "error");
      return;
    }

    try {
      setLoading(true);

      const token = await getAuthToken();
      if (!token) {
        showToast("Not authenticated", "error");
        return;
      }

      const response = await fetch("/api/trips/invite", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          tripId,
          email: email.toLowerCase(),
        }),
      });

      if (!response.ok) {
        const data = await response.json();
        showToast(data.error || "Failed to send invitation", "error");
        return;
      }

      showToast(`Invitation sent to ${email}`, "success");
      setSentEmails([...sentEmails, email.toLowerCase()]);
      setEmail("");
      onInviteSent?.();
    } catch (error) {
      console.error("Error sending invitation:", error);
      showToast("Failed to send invitation", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.1 }}
    >
      <NeuCard>
        <h3 className="mb-4 font-serif-display text-xl font-normal text-brand-ink">
          Invite Members
        </h3>

        <form onSubmit={handleInvite} className="space-y-3">
          <NeuInput
            label="Invite by Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="friend@example.com"
            disabled={loading}
          />
          <Button
            type="submit"
            variant="primary"
            className="w-full whitespace-nowrap text-xs py-2.5"
            disabled={loading || !email.trim()}
          >
            {loading ? "Sending..." : "Send Invite"}
          </Button>
        </form>

        {/* Recently Invited */}
        {sentEmails.length > 0 && (
          <div className="mt-6 border-t border-brand-ink/8 pt-6">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Recently invited
            </p>
            <div className="space-y-2">
              {sentEmails.map((sentEmail, index) => (
                <motion.div
                  key={sentEmail}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex items-center gap-2 text-sm text-brand-muted"
                >
                  <span className="h-2 w-2 shrink-0 rounded-full bg-brand-emerald" />
                  <span className="truncate">{sentEmail}</span>
                </motion.div>
              ))}
            </div>
          </div>
        )}

        <p className="mt-4 text-center text-xs text-brand-light">
          Invitations expire in 7 days
        </p>
      </NeuCard>
    </motion.div>
  );
}
