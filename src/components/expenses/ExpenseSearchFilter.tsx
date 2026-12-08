"use client";

import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import { Expense } from "@/types";
import NeuInput from "@/components/ui/NeuInput";
import { Search, X, SlidersHorizontal, ArrowUpDown, ChevronDown } from "lucide-react";

interface ExpenseSearchFilterProps {
  expenses: Expense[];
  onFilter: (filtered: Expense[]) => void;
}

const CATEGORIES = [
  { value: "all", label: "All Categories" },
  { value: "general", label: "General" },
  { value: "food", label: "Food" },
  { value: "accommodation", label: "Accommodation" },
  { value: "transport", label: "Transport" },
  { value: "activities", label: "Activities" },
  { value: "shopping", label: "Shopping" },
];

const SORT_OPTIONS = [
  { value: "date-desc", label: "Newest First" },
  { value: "date-asc", label: "Oldest First" },
  { value: "amount-desc", label: "Highest Amount" },
  { value: "amount-asc", label: "Lowest Amount" },
  { value: "name-asc", label: "Name A-Z" },
];

const chipBase =
  "rounded-lg px-3 py-1.5 text-xs font-medium transition-all";
const chipActive = "bg-brand-ink text-white shadow-neu-sm";
const chipIdle =
  "border border-brand-ink/10 bg-white text-brand-muted hover:bg-brand-bg-soft hover:text-brand-ink";

export default function ExpenseSearchFilter({
  expenses,
  onFilter,
}: ExpenseSearchFilterProps) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [sortBy, setSortBy] = useState("date-desc");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  useMemo(() => {
    let filtered = [...expenses];

    if (search.trim()) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.category?.toLowerCase().includes(q) ||
          e.paidByUser?.name?.toLowerCase().includes(q)
      );
    }

    if (category !== "all") {
      filtered = filtered.filter((e) => e.category === category);
    }

    if (minAmount) {
      filtered = filtered.filter(
        (e) => e.amount >= parseFloat(minAmount)
      );
    }

    if (maxAmount) {
      filtered = filtered.filter(
        (e) => e.amount <= parseFloat(maxAmount)
      );
    }

    const [sortKey, sortDir] = sortBy.split("-") as [
      string,
      "asc" | "desc"
    ];

    filtered.sort((a, b) => {
      let cmp = 0;
      switch (sortKey) {
        case "date":
          cmp =
            new Date(a.created_at).getTime() -
            new Date(b.created_at).getTime();
          break;
        case "amount":
          cmp = a.amount - b.amount;
          break;
        case "name":
          cmp = a.title.localeCompare(b.title);
          break;
      }
      return sortDir === "desc" ? -cmp : cmp;
    });

    onFilter(filtered);
  }, [search, category, sortBy, minAmount, maxAmount, expenses]);

  const activeFilterCount =
    (category !== "all" ? 1 : 0) +
    (minAmount ? 1 : 0) +
    (maxAmount ? 1 : 0);

  return (
    <div className="mb-4 space-y-3">
      {/* Search bar */}
      <div className="relative">
        <NeuInput
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search expenses by title, category, or payer..."
          icon={<Search className="h-4 w-4" />}
          className="pr-10"
        />
        {search && (
          <button
            onClick={() => setSearch("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-brand-light transition-colors hover:bg-brand-bg-soft hover:text-brand-muted"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Filter toggle + Sort */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`flex w-fit items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium transition-all ${
            showFilters || activeFilterCount > 0
              ? "border border-brand-orange/25 bg-brand-orange/10 text-brand-orange"
              : "border border-brand-ink/10 bg-white text-brand-muted hover:bg-brand-bg-soft hover:text-brand-ink"
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          Filters
          {activeFilterCount > 0 && (
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-orange text-xs text-white">
              {activeFilterCount}
            </span>
          )}
        </button>

        <div className="relative w-full sm:w-auto">
          <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-brand-light" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="w-full appearance-none rounded-xl border border-brand-ink/15 bg-white py-2 pl-9 pr-9 text-sm font-medium text-brand-ink outline-none transition-all hover:border-brand-ink/25 focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20 sm:w-auto"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-brand-light" />
        </div>
      </div>

      {/* Expanded filters */}
      {showFilters && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          className="space-y-3 overflow-hidden rounded-xl border border-brand-ink/8 bg-brand-bg-soft/60 p-4"
        >
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-brand-muted">
              Category
            </label>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => setCategory(cat.value)}
                  className={`${chipBase} ${
                    category === cat.value ? chipActive : chipIdle
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-muted">
                Min Amount
              </label>
              <NeuInput
                type="number"
                step="0.01"
                value={minAmount}
                onChange={(e) => setMinAmount(e.target.value)}
                placeholder="0.00"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-brand-muted">
                Max Amount
              </label>
              <NeuInput
                type="number"
                step="0.01"
                value={maxAmount}
                onChange={(e) => setMaxAmount(e.target.value)}
                placeholder="999.99"
              />
            </div>
          </div>

          {activeFilterCount > 0 && (
            <button
              onClick={() => {
                setCategory("all");
                setMinAmount("");
                setMaxAmount("");
              }}
              className="text-xs font-semibold text-brand-orange hover:underline"
            >
              Clear all filters
            </button>
          )}
        </motion.div>
      )}
    </div>
  );
}
