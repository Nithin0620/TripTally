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
  const [draft, setDraft] = useState(initialQuestion || "");
  const [turns, setTurns] = useState<AssistantTurn[]>([]);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const autoAskedRef = useRef(false);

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

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex justify-end"
    >
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={onClose} />

      <motion.aside
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", damping: 30, stiffness: 300 }}
        className="relative flex h-full w-full flex-col bg-white shadow-2xl sm:max-w-lg"
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Trip AI Assistant</h2>
              <p className="max-w-[240px] truncate text-[11px] text-slate-500">
                {destination || tripTitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close AI assistant"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div ref={scrollRef} className="flex-1 space-y-5 overflow-y-auto bg-slate-50/70 px-4 py-5">
          {turns.length === 0 ? (
            <div className="mx-auto mt-10 max-w-[320px] text-center">
              <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-50 text-violet-600">
                <Sparkles className="h-7 w-7" />
              </div>
              <p className="text-sm font-bold text-slate-800">Ask anything about this trip</p>
              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Get grounded suggestions using this trip&apos;s plan, spending, and live travel tools.
                Answers are read-only.
              </p>
            </div>
          ) : (
            turns.map((turn) => (
              <div key={turn.id} className="space-y-3">
                <div className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-sm bg-violet-600 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-white shadow-sm">
                    {turn.question}
                  </div>
                </div>

                {turn.pending ? (
                  <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-3.5 py-3 text-xs font-semibold text-slate-500 shadow-sm">
                    <Loader2 className="h-4 w-4 animate-spin text-violet-600" />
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
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="mb-2 flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-violet-600">
                      <Sparkles className="h-3.5 w-3.5" />
                      AI answer
                    </div>
                    <p className="whitespace-pre-wrap break-words text-xs leading-relaxed text-slate-700">
                      {turn.response.answer}
                    </p>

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
                        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
                          Suggested next steps
                        </p>
                        {turn.response.suggestions.map((suggestion, index) => {
                          const Icon = SUGGESTION_ICONS[suggestion.type] || Sparkles;
                          return (
                            <div
                              key={`${turn.id}-suggestion-${index}`}
                              className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                            >
                              <div className="flex items-start gap-2.5">
                                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-white text-violet-600 shadow-sm">
                                  <Icon className="h-3.5 w-3.5" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold text-slate-800">{suggestion.title}</p>
                                  <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                                    {suggestion.detail}
                                  </p>
                                  <div className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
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
                                      className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[10px] font-bold text-white transition-colors hover:bg-slate-700"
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

                    <p className="mt-3 text-[10px] text-slate-400">
                      {turn.response.meta.provider} · {turn.response.meta.modelId}
                      {turn.response.cached ? " · cached" : ""}
                    </p>
                  </div>
                ) : null}
              </div>
            ))
          )}
        </div>

        <div className="border-t border-slate-200 p-4">
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {QUICK_QUESTIONS.map((question) => (
              <button
                key={question}
                type="button"
                onClick={() => void ask(question)}
                disabled={sending}
                className="shrink-0 rounded-full border border-violet-200 bg-violet-50 px-3 py-1.5 text-[10px] font-semibold text-violet-700 transition-colors hover:bg-violet-100 disabled:opacity-40"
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
              className="max-h-32 min-h-[42px] flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-800 outline-none transition focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
            />
            <button
              type="button"
              onClick={() => void ask(draft)}
              disabled={!draft.trim() || sending}
              className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-violet-600 text-white transition-colors hover:bg-violet-700 disabled:opacity-40"
              aria-label="Ask AI"
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </div>
          <p className="mt-2 text-center text-[10px] text-slate-400">
            Suggestions are read-only. Confirm before adding anything to the itinerary.
          </p>
        </div>
      </motion.aside>
    </motion.div>
  );
}
