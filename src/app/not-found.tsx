import Link from "next/link";
import { Compass, Home, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <main className="min-h-[85vh] flex items-center justify-center px-4 py-28">
      <div className="mx-auto max-w-md text-center bg-white/90 backdrop-blur-xl border border-brand-ink/10 rounded-3xl p-8 sm:p-10 shadow-warm-bar">
        <div className="inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-bg-mid text-brand-orange mb-6 shadow-neu-sm border border-brand-ink/8">
          <Compass className="h-8 w-8" />
        </div>
        <span className="inline-block px-3 py-1 bg-brand-bg text-brand-ink text-xs font-semibold rounded-full mb-3">
          404 Error
        </span>
        <h1 className="font-serif-display text-3xl sm:text-4xl font-normal text-brand-ink mb-3">
          Off the Trail
        </h1>
        <p className="text-sm text-brand-muted mb-8 leading-relaxed">
          The destination or route you&apos;re looking for doesn&apos;t exist or has moved.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-ink px-5 py-2.5 text-sm font-semibold text-white shadow-neu-sm hover:bg-brand-ink/90 transition-all"
          >
            <Home className="h-4 w-4" />
            <span>Return Home</span>
          </Link>
          <Link
            href="/dashboard"
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-brand-ink/15 bg-white px-5 py-2.5 text-sm font-semibold text-brand-ink hover:bg-brand-bg-soft transition-all"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Dashboard</span>
          </Link>
        </div>
      </div>
    </main>
  );
}
