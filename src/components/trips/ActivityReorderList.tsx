"use client";

import { motion, AnimatePresence } from "framer-motion";
import { ArrowDown, ArrowUp, Calendar, ChevronsUp, MapPin, Pencil, Trash2 } from "lucide-react";
import { activitiesApi } from "@/lib/api/activities";
import { Activity } from "@/types";
import NeuCard from "@/components/ui/NeuCard";

interface ActivityReorderListProps {
  tripId: string;
  activities: Activity[];
  onReorder: (activities: Activity[]) => void;
  onEdit: (activity: Activity) => void;
  onDelete: (activityId: string) => void;
  showToast: (message: string, type: "success" | "error" | "info") => void;
}

export default function ActivityReorderList({
  tripId,
  activities,
  onReorder,
  onEdit,
  onDelete,
  showToast,
}: ActivityReorderListProps) {
  const sorted = [...activities].sort(
    (a, b) => (a.order_index ?? 0) - (b.order_index ?? 0)
  );

  const handleMove = async (index: number, direction: "up" | "down") => {
    const newIndex = direction === "up" ? index - 1 : index + 1;
    if (newIndex < 0 || newIndex >= sorted.length) return;

    const newSorted = [...sorted];
    const [moved] = newSorted.splice(index, 1);
    newSorted.splice(newIndex, 0, moved);

    const reordered = newSorted.map((a, i) => ({
      id: a.id,
      order_index: i,
    }));

    onReorder(newSorted);

    const { error } = await activitiesApi.reorderActivities(tripId, reordered);
    if (error) {
      showToast("Failed to reorder", "error");
    }
  };

  const handleMoveTop = async (index: number) => {
    if (index === 0) return;
    const newSorted = [...sorted];
    const [moved] = newSorted.splice(index, 1);
    newSorted.unshift(moved);

    const reordered = newSorted.map((a, i) => ({
      id: a.id,
      order_index: i,
    }));

    onReorder(newSorted);

    const { error } = await activitiesApi.reorderActivities(tripId, reordered);
    if (error) {
      showToast("Failed to reorder", "error");
    }
  };

  return (
    <div className="space-y-2">
      <p className="mb-3 text-xs text-brand-muted">
        Use the arrows to change the order activities appear in your itinerary.
      </p>
      <AnimatePresence>
        {sorted.map((activity, index) => (
          <motion.div
            key={activity.id}
            layout
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            <NeuCard className="!p-3">
              <div className="flex items-center gap-3">
                {/* Order controls */}
                <div className="flex flex-col items-center gap-0.5">
                  <button
                    type="button"
                    onClick={() => handleMove(index, "up")}
                    disabled={index === 0}
                    className="p-0.5 text-brand-light transition-colors hover:text-brand-orange disabled:opacity-30"
                    title="Move up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-brand-bg-mid text-xs font-bold text-brand-ink">
                    {index + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleMove(index, "down")}
                    disabled={index === sorted.length - 1}
                    className="p-0.5 text-brand-light transition-colors hover:text-brand-orange disabled:opacity-30"
                    title="Move down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                </div>

                {/* Activity info */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-brand-ink">
                    {activity.title}
                  </p>
                  <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-brand-muted">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3 text-brand-light" />
                      {new Date(activity.activity_date).toLocaleDateString(
                        "en-US",
                        { month: "short", day: "numeric" }
                      )}
                    </span>
                    {activity.location && (
                      <span className="inline-flex min-w-0 items-center gap-1">
                        <MapPin className="h-3 w-3 shrink-0 text-brand-light" />
                        <span className="truncate">{activity.location}</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleMoveTop(index)}
                    disabled={index === 0}
                    className="rounded-lg p-1.5 text-brand-light transition-colors hover:bg-brand-bg-soft hover:text-brand-orange disabled:opacity-30"
                    title="Move to top"
                  >
                    <ChevronsUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onEdit(activity)}
                    className="rounded-lg p-1.5 text-brand-light transition-colors hover:bg-brand-bg-soft hover:text-brand-orange"
                    title="Edit"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDelete(activity.id)}
                    className="rounded-lg p-1.5 text-brand-light transition-colors hover:bg-red-50 hover:text-red-500"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </NeuCard>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
