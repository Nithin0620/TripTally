"use client";

import { InputHTMLAttributes, forwardRef } from "react";

interface NeuInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  icon?: React.ReactNode;
}

const NeuInput = forwardRef<HTMLInputElement, NeuInputProps>(
  ({ label, error, hint, icon, className = "", ...props }, ref) => {
    return (
      <div className="w-full text-left">
        {label && (
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-brand-muted">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {icon && (
            <span className="absolute left-3.5 text-brand-light pointer-events-none flex items-center">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            className={`w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm font-medium text-brand-ink placeholder:text-brand-light transition-all duration-150 outline-none disabled:bg-brand-bg-soft disabled:text-brand-light disabled:cursor-not-allowed ${
              icon ? "pl-10" : ""
            } ${
              error
                ? "border-rose-300 focus:border-brand-heart focus:ring-2 focus:ring-rose-100"
                : "border-brand-ink/15 hover:border-brand-ink/25 focus:border-brand-orange focus:ring-2 focus:ring-brand-orange/20"
            } ${className}`}
            {...props}
          />
        </div>
        {error && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
        {hint && !error && <p className="mt-1.5 text-xs text-brand-muted">{hint}</p>}
      </div>
    );
  }
);

NeuInput.displayName = "NeuInput";

export default NeuInput;
