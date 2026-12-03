"use client";

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { User } from "@/types";
import NotificationCenter from "@/components/notifications/NotificationCenter";

type NavItem = {
  label: string;
  href: string;
};

interface MobileMenuProps {
  isOpen: boolean;
  navItems: NavItem[];
  pathname: string;
  user: User | null;
  onLogout: () => Promise<void>;
  onClose: () => void;
}

export default function MobileMenu({
  isOpen,
  navItems,
  pathname,
  user,
  onLogout,
  onClose,
}: MobileMenuProps) {
  const handleLogout = async () => {
    await onLogout();
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
          className="mt-2 overflow-hidden rounded-2xl border border-brand-ink/10 bg-[#fdf0e7]/95 p-4 text-brand-ink shadow-warm-bar backdrop-blur-xl md:hidden"
        >
          <div className="space-y-1.5">
            {navItems.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(item.href));

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={`group relative block rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? "bg-white text-brand-ink shadow-neu-sm"
                      : "text-brand-muted hover:bg-white/70 hover:text-brand-ink"
                  }`}
                >
                  <span>{item.label}</span>
                  <span
                    className={`absolute bottom-1.5 left-4 h-[1.5px] bg-brand-orange transition-all duration-300 ${
                      isActive ? "w-8" : "w-0 group-hover:w-8"
                    }`}
                  />
                </Link>
              );
            })}
            <Link
              href="/map"
              onClick={onClose}
              className={`block rounded-xl px-4 py-2.5 text-sm font-medium transition-all duration-200 ${
                pathname === "/map"
                  ? "bg-white text-brand-ink shadow-neu-sm"
                  : "text-brand-muted hover:bg-white/70 hover:text-brand-ink"
              }`}
            >
              Interactive Map
            </Link>
          </div>

          <div className="mt-4 space-y-2 border-t border-brand-ink/10 pt-4">
            {user && (
              <div className="flex items-center justify-between px-4 py-1.5">
                <span className="text-sm font-semibold text-brand-ink truncate">
                  {user.name || user.email}
                </span>
                <NotificationCenter />
              </div>
            )}

            {user && (
              <Link
                href="/profile"
                onClick={onClose}
                className="block rounded-xl px-4 py-2.5 text-sm font-medium text-brand-muted transition-all duration-200 hover:bg-white/70 hover:text-brand-ink"
              >
                Profile &amp; Settings
              </Link>
            )}

            {!user && (
              <Link
                href="/login"
                onClick={onClose}
                className="block rounded-xl px-4 py-2.5 text-sm font-medium text-brand-muted transition-all duration-200 hover:bg-white/70 hover:text-brand-ink"
              >
                Log In
              </Link>
            )}

            {user && (
              <button
                type="button"
                onClick={handleLogout}
                className="block w-full rounded-xl px-4 py-2.5 text-left text-sm font-medium text-brand-muted transition-all duration-200 hover:bg-white/70 hover:text-brand-ink"
              >
                Logout
              </button>
            )}

            <Link
              href={user ? "/dashboard" : "/register"}
              onClick={onClose}
              className="block rounded-xl bg-brand-ink px-4 py-3 text-center text-sm font-semibold text-white transition-all duration-200 hover:bg-brand-ink/90"
            >
              {user ? "Go to Dashboard" : "Get Started"}
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
