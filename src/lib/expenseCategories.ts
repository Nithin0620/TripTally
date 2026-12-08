import {
  Utensils,
  BedDouble,
  Car,
  Tickets,
  ShoppingBag,
  Receipt,
  Plane,
  Tag,
  type LucideIcon,
} from "lucide-react";

export interface CategoryMeta {
  label: string;
  color: string;
  tint: string;
  Icon: LucideIcon;
}

export const CATEGORY_META: Record<string, CategoryMeta> = {
  food: { label: "Food & Dining", color: "#f39419", tint: "#fef2e2", Icon: Utensils },
  accommodation: { label: "Stay", color: "#1d1a1c", tint: "#f0eef0", Icon: BedDouble },
  transport: { label: "Transport", color: "#e0a545", tint: "#fbf2df", Icon: Car },
  activities: { label: "Activities", color: "#ff4d5e", tint: "#ffe8ea", Icon: Tickets },
  shopping: { label: "Shopping", color: "#10b981", tint: "#e5f8f0", Icon: ShoppingBag },
  flights: { label: "Flights", color: "#06b6d4", tint: "#e0f7fc", Icon: Plane },
  general: { label: "General", color: "#8a7f83", tint: "#f2eff0", Icon: Receipt },
  other: { label: "Other", color: "#c9b6ab", tint: "#f6efe9", Icon: Tag },
};

const FALLBACK: CategoryMeta = {
  label: "General",
  color: "#8a7f83",
  tint: "#f2eff0",
  Icon: Receipt,
};

export function getCategoryMeta(category?: string): CategoryMeta {
  const key = (category || "general").toLowerCase();
  return CATEGORY_META[key] || { ...FALLBACK, label: category || FALLBACK.label };
}
