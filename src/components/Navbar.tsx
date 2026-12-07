"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { usePathname, useRouter } from "next/navigation";
import MobileMenu from "@/components/MobileMenu";
import BrandLogo from "@/components/BrandLogo";
import NotificationCenter from "@/components/notifications/NotificationCenter";
import { ChevronDown, Globe, LogOut, Menu, User as UserIcon } from "lucide-react";

const navItems = [
  { label: "Explore", href: "/explore" },
  { label: "AI Planner", href: "/ai-planner" },
  { label: "Templates", href: "/templates" },
  { label: "Dashboard", href: "/dashboard" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolledPastHero, setScrolledPastHero] = useState(false);
  const { user, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isLanding = pathname === "/";

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    const updateScroll = () => {
      const threshold = window.innerHeight * 0.3;
      setScrolledPastHero(window.scrollY > threshold);
    };

    updateScroll();
    window.addEventListener("scroll", updateScroll, { passive: true });
    window.addEventListener("resize", updateScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateScroll);
      window.removeEventListener("resize", updateScroll);
    };
  }, [pathname]);

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const isSolid = !isLanding || scrolledPastHero || mobileOpen;

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 h-[74px] transition-all duration-500 ${
        isSolid
          ? "bg-[#f7d9c6]/86 backdrop-blur-[14px] text-brand-ink border-b border-brand-ink/10"
          : "bg-transparent text-white/95 border-b border-white/25"
      }`}
    >
      <div className="mx-auto flex h-full w-full items-center justify-between px-[clamp(20px,9.5vw,170px)]">
        {/* Left: Wordmark + Divider + Quick context */}
        <div className="flex items-center">
          <Link
            href="/"
            className="transition-opacity hover:opacity-90"
            aria-label="TripTally Home"
          >
            <BrandLogo tone={isSolid ? "dark" : "light"} size="md" />
          </Link>

          <span
            aria-hidden="true"
            className={`mx-7 hidden h-[42px] w-px lg:block transition-colors duration-500 ${
              isSolid ? "bg-brand-ink/25" : "bg-white/45"
            }`}
          />

          <Link
            href="/explore"
            className="hidden items-center gap-1 text-[12.5px] font-medium opacity-85 transition-opacity hover:opacity-100 lg:inline-flex"
          >
            <span>Travelers</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Center: Primary Navigation Links */}
        <nav className="hidden items-center gap-[32px] lg:gap-[44px] md:flex" aria-label="Primary">
          {navItems.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group relative py-1 text-[14.5px] font-medium transition-opacity ${
                  isActive ? "opacity-100" : "opacity-85 hover:opacity-100"
                }`}
              >
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute bottom-0 left-0 h-[1.5px] w-full origin-right scale-x-0 transition-transform duration-300 ease-out group-hover:origin-left group-hover:scale-x-100 ${
                    isActive ? "origin-left scale-x-100" : ""
                  } ${isSolid ? "bg-brand-ink" : "bg-white"}`}
                />
              </Link>
            );
          })}
        </nav>

        {/* Right: Plan Action + Globe + Notifications + User Pill */}
        <div className="flex items-center gap-3.5 sm:gap-4">
          <Link
            href={user ? "/dashboard" : "/ai-planner"}
            className="hidden text-[14px] font-medium opacity-90 transition-opacity hover:opacity-100 lg:inline-block"
          >
            {user ? "My Trips" : "Plan a Trip"}
          </Link>

          <Link
            href="/map"
            aria-label="Interactive Map"
            title="Interactive Map"
            className="hidden h-8 w-8 items-center justify-center rounded-full opacity-85 transition-opacity hover:opacity-100 sm:inline-flex"
          >
            <Globe className="h-[18px] w-[18px]" strokeWidth={1.6} />
          </Link>

          {user && (
            <div className="hidden md:flex items-center">
              <NotificationCenter />
            </div>
          )}

          {/* Desktop User Pill -> Profile / Login */}
          <Link
            href={user ? "/profile" : "/login"}
            aria-label={user ? "Profile & Settings" : "Sign in"}
            title={user ? "Profile & Settings" : "Sign in"}
            className={`hidden md:inline-flex items-center gap-2 rounded-[9px] border-[1.5px] px-2.5 py-1.5 transition-all duration-300 ${
              isSolid
                ? "border-brand-ink/40 hover:border-brand-ink hover:bg-brand-ink/5"
                : "border-white/65 hover:border-white hover:bg-white/10"
            }`}
          >
            <Menu className="h-3.5 w-3.5" strokeWidth={1.8} />
            <span
              className={`flex h-[22px] w-[22px] items-center justify-center overflow-hidden rounded-full ${
                isSolid ? "bg-brand-ink text-white" : "bg-white text-brand-ink"
              }`}
            >
              {user?.profile_image ? (
                <img
                  src={user.profile_image}
                  alt={user.name || user.email}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserIcon className="h-3.5 w-3.5" />
              )}
            </span>
          </Link>

          {user && (
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              title="Log out"
              className="hidden md:inline-flex h-8 w-8 items-center justify-center rounded-full opacity-80 transition-opacity hover:opacity-100"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.7} />
            </button>
          )}

          {/* Mobile Menu Trigger Pill */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
            className={`inline-flex md:hidden items-center gap-2 rounded-[9px] border-[1.5px] px-2.5 py-1.5 transition-all duration-300 ${
              isSolid
                ? "border-brand-ink/40 text-brand-ink"
                : "border-white/65 text-white"
            }`}
          >
            <Menu className="h-4 w-4" strokeWidth={1.8} />
            <span
              className={`flex h-[22px] w-[22px] items-center justify-center overflow-hidden rounded-full ${
                isSolid ? "bg-brand-ink text-white" : "bg-white text-brand-ink"
              }`}
            >
              {user?.profile_image ? (
                <img
                  src={user.profile_image}
                  alt={user.name || user.email}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <UserIcon className="h-3.5 w-3.5" />
              )}
            </span>
          </button>
        </div>
      </div>

      <div className="px-[clamp(20px,9.5vw,170px)]">
        <MobileMenu
          isOpen={mobileOpen}
          navItems={navItems}
          pathname={pathname}
          user={user}
          onLogout={handleLogout}
          onClose={() => setMobileOpen(false)}
        />
      </div>
    </header>
  );
}
