"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  Car,
  Compass,
  Info,
  Loader2,
  MapPin,
  Plus,
  Send,
  Sparkles,
  Utensils,
  Wallet,
  X,
} from "lucide-react";
import { tripAiApi, type TripAIAskResponse, type TripAISuggestion } from "@/lib/api";

interface TripAIAssistantDrawerProps {
  tripId: string;
  tripTitle: string;
  destination?: string;
  initialQuestion?: string;
  canEdit?: boolean;
  onClose: () => void;
  onAddSuggestion: (suggestion: TripAISuggestion) => void;
  showToast: (message: string, type: "success" | "error" | "info") => void;
}

interface AssistantTurn {
  id: string;
  question: string;
  response?: TripAIAskResponse;
  error?: string;
  pending?: boolean;
}

const QUICK_QUESTIONS = [
  "Suggest 3 activities we will love",
  "What should we pack for the weather?",
  "Where can we eat nearby?",
  "How can we stay within budget?",
];

const SUGGESTION_ICONS = {
  activity: Compass,
  food: Utensils,
  transport: Car,
  budget: Wallet,
  general: Sparkles,
};

const TYPEWRITER_INTERVAL_MS = 16;
const TYPEWRITER_TARGET_TICKS = 200;
const TURNS_STORAGE_PREFIX = "trip-ai-assistant-turns:";

function loadStoredTurns(storageKey: string): AssistantTurn[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.sessionStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return (parsed as AssistantTurn[])
      .filter((turn): turn is AssistantTurn => Boolean(turn) && typeof turn.id === "string")
      .map((turn) =>
        turn.pending
          ? {
              ...turn,
              pending: false,
              error: "The previous response was interrupted. Please ask again.",
            }
          : turn
      );
  } catch {
    return [];
  }
}

function TypewriterText({
  text,
  instant = false,
  onReveal,
  onDone,
}: {
  text: string;
  instant?: boolean;
  onReveal?: () => void;
  onDone?: () => void;
}) {
  const [visible, setVisible] = useState("");
  const [done, setDone] = useState(false);
  const onRevealRef = useRef(onReveal);
  const onDoneRef = useRef(onDone);

  useEffect(() => {
    onRevealRef.current = onReveal;
  }, [onReveal]);

  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    if (instant || prefersReduced) {
      setVisible(text);
      setDone(true);
      onDoneRef.current?.();
      return;
    }

    setVisible("");
    setDone(false);
    let index = 0;
    const step = Math.max(1, Math.ceil(text.length / TYPEWRITER_TARGET_TICKS));
    const timer = window.setInterval(() => {
      index = Math.min(text.length, index + step);
      setVisible(text.slice(0, index));
      onRevealRef.current?.();
      if (index >= text.length) {
        window.clearInterval(timer);
        setDone(true);
        onDoneRef.current?.();
      }
    }, TYPEWRITER_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [text, instant]);

  return (
    <span>
      <span aria-hidden="true">
        {visible}
        {!done ? (
          <span className="ml-0.5 inline-block h-3 w-[2px] translate-y-[1px] animate-pulse rounded-full bg-brand-orange align-baseline" />
        ) : null}
      </span>
      <span className="sr-only">{text}</span>
    </span>
  );
}

export default function TripAIAssistantDrawer({
  tripId,
  tripTitle,
  destination,
  initialQuestion,
  canEdit = false,
  onClose,
  onAddSuggestion,
  showToast,
}: TripAIAssistantDrawerProps) {
  const storageKey = `${TURNS_STORAGE_PREFIX}${tripId}`;
  const [draft, setDraft] = useState(initialQuestion || "");
  const [turns, setTurns] = useState<AssistantTurn[]>(() => loadStoredTurns(storageKey));
  const initialTurnIdsRef = useRef<Set<string>>(new Set(turns.map((turn) => turn.id)));
  const [sending, setSending] = useState(false);
  const [revealedAnswers, setRevealedAnswers] = useState<Record<string, boolean>>(() => {
    const revealed: Record<string, boolean> = {};
    for (const turn of turns) {
      if (turn.response) revealed[turn.id] = true;
    }
    return revealed;
  });
  const scrollRef = useRef<HTMLDivElement>(null);
  const autoAskedRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(storageKey, JSON.stringify(turns));
    } catch {
      // Ignore storage quota or privacy-mode errors.
    }
  }, [storageKey, turns]);

  const scrollToBottomIfNear = useCallback(() => {
    const node = scrollRef.current;
    if (!node) return;
    const distanceFromBottom = node.scrollHeight - node.scrollTop - node.clientHeight;
    if (distanceFromBottom < 120) {
      node.scrollTop = node.scrollHeight;
    }
  }, []);

  const markAnswerRevealed = useCallback((turnId: string) => {
    setRevealedAnswers((previous) =>
      previous[turnId] ? previous : { ...previous, [turnId]: true }
    );
  }, []);

  const ask = useCallback(
    async (question: string) => {
      const trimmed = question.trim();
      if (!trimmed || sending) return;

      const turnId = `ask-${Date.now()}`;
      setTurns((previous) => [
        ...previous,
        { id: turnId, question: trimmed, pending: true },
      ]);
      setDraft("");
      setSending(true);

      const result = await tripAiApi.ask(tripId, trimmed);
      setSending(false);

      if (result.error || !result.data?.success) {
        const message = result.error || "Unable to answer that question";
        setTurns((previous) =>
          previous.map((turn) =>
            turn.id === turnId ? { ...turn, pending: false, error: message } : turn
          )
        );
        showToast(message, "error");
        return;
      }

      setTurns((previous) =>
        previous.map((turn) =>
          turn.id === turnId
            ? { ...turn, pending: false, response: result.data }
            : turn
        )
      );
    },
    [sending, showToast, tripId]
  );

  useEffect(() => {
    if (!initialQuestion || autoAskedRef.current) return;
    autoAskedRef.current = true;
    void ask(initialQuestion);
  }, [ask, initialQuestion]);

  useEffect(() => {
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [sending, turns.length]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex justify-end"
    >
      <div className="absolute inset-0 bg-brand-ink/45 backdrop-blur-sm" onClick={onClose} />

      <motion.aside
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="relative flex h-full w-full flex-col bg-white shadow-warm-bar sm:max-w-lg"
      >
        <div className="flex items-center justify-between border-b border-brand-ink/10 bg-brand-bg-soft/70 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-bg-mid text-brand-orange">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif-display text-lg font-normal text-brand-ink">Trip AI Assistant</h2>
              <p className="max-w-[240px] truncate text-[11px] text-brand-muted">
                {destination || tripTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 text-brand-muted transition-colors hover:bg-brand-ink/8 hover:text-brand-ink"
            aria-label="Close AI assistant"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 space-y-5 overflow-y-auto bg-brand-bg-soft/40 px-4 py-5">
          {turns.length === 0 ? (
            <div className="mx-auto mt-10 max-w-[320px] text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-bg-mid text-brand-orange">
                <Sparkles className="h-7 w-7" />
              </div>
              <p className="font-serif-display text-lg font-normal text-brand-ink">Ask anything about this trip</p>
              <p className="mt-1 text-xs leading-relaxed text-brand-muted">
                Get grounded suggestions using this trip&apos;s plan, spending, and live travel tools.
                Answers are read-only.
              </p>
            </div>
          ) : (
            turns.map((turn) => (
              <div key={turn.id} className="space-y-3">
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-ink px-3.5 py-2.5 text-xs font-medium leading-relaxed text-white shadow-sm">
                    {turn.question}
                  </div>
                </div>

                {turn.pending ? (
                  <div className="flex items-center gap-2 rounded-2xl border border-brand-ink/10 bg-white px-3.5 py-3 text-xs font-semibold text-brand-muted shadow-sm">
                    <Loader2 className="h-4 w-4 animate-spin text-brand-orange" />
                    Checking trip context and live tools...
                  </div>
                ) : null}

                {turn.error ? (
                  <div className="flex items-start gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-xs text-rose-700">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    <span>{turn.error}</span>
                  </div>
                ) : null}

                {turn.response ? (
                  <div className="rounded-2xl border border-brand-ink/10 bg-white p-4 shadow-neu-sm">
                    <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-brand-orange">
                      <Sparkles className="h-3.5 w-3.5" />
                      AI answer
                    </div>
                    <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-brand-ink">
                      <TypewriterText
                        text={turn.response.answer}
                        instant={initialTurnIdsRef.current.has(turn.id)}
                        onReveal={scrollToBottomIfNear}
                        onDone={() => markAnswerRevealed(turn.id)}
                      />
                    </p>

                    {revealedAnswers[turn.id] ? (
                      <>
                        {turn.response.warnings.length > 0 ? (
                          <div className="mt-3 space-y-1.5 rounded-xl bg-amber-50 p-3">
                            {turn.response.warnings.map((warning, index) => (
                              <p key={`${turn.id}-warning-${index}`} className="flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-800">
                                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                                {warning}
                              </p>
                            ))}
                          </div>
                        ) : null}

                        {turn.response.suggestions.length > 0 ? (
                          <div className="mt-4 space-y-2">
                            <p className="text-[10px] font-bold uppercase tracking-wide text-brand-light">
                              Suggested next steps
                            </p>
                            {turn.response.suggestions.map((suggestion, index) => {
                              const Icon = SUGGESTION_ICONS[suggestion.type] || Sparkles;
                              return (
                                <div
                                  key={`${turn.id}-suggestion-${index}`}
                                  className="rounded-xl border border-brand-ink/10 bg-brand-bg-soft/60 p-3"
                                >
                                  <div className="flex items-start gap-2.5">
                                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-brand-orange shadow-sm">
                                      <Icon className="h-3.5 w-3.5" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <p className="text-xs font-bold text-brand-ink">{suggestion.title}</p>
                                      <p className="mt-1 text-[11px] leading-relaxed text-brand-muted">
                                        {suggestion.detail}
                                      </p>
                                      <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-brand-light">
                                        {suggestion.placeName ? (
                                          <span className="inline-flex items-center gap-1">
                                            <MapPin className="h-3 w-3" />
                                            {suggestion.placeName}
                                          </span>
                                        ) : null}
                                        {suggestion.estimatedCost ? (
                                          <span className="inline-flex items-center gap-1">
                                            <Wallet className="h-3 w-3" />
                                            {suggestion.estimatedCost}
                                          </span>
                                        ) : null}
                                        <span className="inline-flex items-center gap-1">
                                          <Info className="h-3 w-3" />
                                          {suggestion.source}
                                        </span>
                                      </div>
                                      {canEdit ? (
                                        <button
                                          type="button"
                                          onClick={() => onAddSuggestion(suggestion)}
                                          className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-brand-ink px-2.5 py-1.5 text-[10px] font-bold text-white transition-colors hover:bg-brand-orange"
                                        >
                                          <Plus className="h-3 w-3" />
                                          Add to itinerary
                                        </button>
                                      ) : null}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : null}

                        <p className="mt-3 text-[10px] text-brand-light">
                          {turn.response.meta.provider} · {turn.response.meta.modelId}
                          {turn.response.cached ? " · cached" : ""}
                        </p>
                      </>
                    ) : null}
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>

        <div className="border-t border-brand-ink/10 bg-brand-bg-soft/40 p-4">
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {QUICK_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => void ask(question)}
                disabled={sending}
                className="shrink-0 rounded-full border border-brand-orange/25 bg-brand-bg-soft px-3 py-1.5 text-[10px] font-semibold text-brand-orange transition-colors hover:bg-brand-bg-mid disabled:opacity-40"
              >
                {question}
              </button>
            ))}
          </div>
          <div className="flex items-end gap-2">
            <textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void ask(draft);
                }
              }}
              rows={1}
              maxLength={1000}
              placeholder="Ask about this trip..."
              className="max-h-32 min-h-[42px] flex-1 resize-none rounded-xl border border-brand-ink/15 bg-white px-3.5 py-2.5 text-xs text-brand-ink outline-none transition placeholder:text-brand-light focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
            />
            <button
              type="button"
              onClick={() => void ask(draft)}
              disabled={!draft.trim() || sending}
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-brand-orange text-white transition-colors hover:bg-brand-accent-hover disabled:opacity-40"
              aria-label="Ask AI"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-2 text-center text-[10px] text-brand-light">
            Suggestions are read-only. Confirm before adding anything to the itinerary.
          </p>
        </div>
      </motion.aside>
    </motion.div>
  );
}
