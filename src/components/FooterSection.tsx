"use client";

import Link from "next/link";

export default function FooterSection() {
  return (
    <footer className="border-t border-brand-ink/10 bg-brand-bg-soft py-14 text-brand-ink">
      <div className="mx-auto max-w-7xl px-[clamp(20px,5vw,64px)]">
        <div className="grid gap-10 md:grid-cols-4">
          <div>
            <Link href="/" className="font-serif-display text-2xl font-normal text-brand-ink">
              TripTally
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-brand-muted">
              Curated itineraries, collaborative trip planning, and effortless group expense splitting.
            </p>
          </div>

          <div>
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-brand-ink">
              Product
            </h4>
            <div className="space-y-2.5">
              <Link href="/dashboard" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Dashboard
              </Link>
              <Link href="/explore" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Explore Places
              </Link>
              <Link href="/ai-planner" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                AI Trip Planner
              </Link>
              <Link href="/templates" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Templates
              </Link>
            </div>
          </div>

          <div>
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-brand-ink">
              Navigation
            </h4>
            <div className="space-y-2.5">
              <Link href="/map" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Interactive Map
              </Link>
              <Link href="/profile" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Profile &amp; Settings
              </Link>
              <Link href="/login" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Sign In
              </Link>
            </div>
          </div>

          <div>
            <h4 className="mb-4 text-xs font-semibold uppercase tracking-wider text-brand-ink">
              Support
            </h4>
            <div className="space-y-2.5">
              <Link href="/register" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Create Account
              </Link>
              <Link href="/forgot-password" className="block text-sm text-brand-muted transition hover:text-brand-ink">
                Reset Password
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-brand-ink/10 pt-8 text-xs text-brand-light sm:flex-row">
          <p>&copy; 2026 TripTally. All rights reserved.</p>
          <p>Crafted for modern group travel.</p>
        </div>
      </div>
    </footer>
  );
}
