"use client";

import { motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Button from "@/components/ui/Button";
import NeuInput from "@/components/ui/NeuInput";
import GoogleIdentityScript from "@/components/GoogleIdentityScript";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/useToast";
import { useGoogleSignIn } from "@/hooks/useGoogleSignIn";
import Toast from "@/components/ui/Toast";
import BrandLogo from "@/components/BrandLogo";
import { Sparkles, Mail, Lock, ArrowRight, Loader2 } from "lucide-react";

declare global {
  interface Window {
    google: any;
  }
}

function getPostLoginTarget(): string {
  if (typeof window === "undefined") return "/dashboard";
  const redirect = new URLSearchParams(window.location.search).get("redirect");
  if (redirect && redirect.startsWith("/") && !redirect.startsWith("//")) {
    return redirect;
  }
  return "/dashboard";
}

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const { user, loading: authLoading, login, loginWithGoogle } = useAuth();
  const router = useRouter();
  const { toasts, showToast, removeToast } = useToast();
  const googleButtonRef = useRef<HTMLDivElement | null>(null);
  const [verificationEmail, setVerificationEmail] = useState("");

  useEffect(() => {
    if (authLoading || !user) return;
    router.replace(getPostLoginTarget());
  }, [authLoading, user, router]);

  useGoogleSignIn({
    clientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '',
    onSuccess: async (token) => {
      const result = await loginWithGoogle(token);

      if (result.error) {
        showToast(result.error, 'error');
      } else {
        showToast('Welcome back!', 'success');
        setTimeout(() => router.push(getPostLoginTarget()), 800);
      }
    },
    onError: (error) => {
      console.error('Google Sign-In initialization error:', error);
      showToast('Google authentication unavailable', 'error');
    },
    buttonRef: googleButtonRef,
    context: 'signin',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const result = await login(email, password);
      
      if (result.error) {
        if (result.code === 'EMAIL_NOT_VERIFIED') {
          setVerificationEmail(result.hint || email);
        }
        showToast(result.error, 'error');
      } else {
        showToast('Login successful!', 'success');
        setTimeout(() => router.push(getPostLoginTarget()), 800);
      }
    } catch {
      showToast('An unexpected error occurred', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <GoogleIdentityScript />
      <div className="min-h-screen flex items-center justify-center px-4 py-28">
        <motion.div
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-md rounded-3xl border border-brand-ink/10 bg-white/95 p-8 shadow-warm-bar backdrop-blur-xl"
        >
          {/* Logo & Header */}
          <div className="text-center mb-8">
            <Link href="/" className="inline-flex justify-center mb-4">
              <BrandLogo tone="dark" size="md" />
            </Link>
            <h1 className="font-serif-display text-3xl font-normal text-brand-ink tracking-tight">
              Welcome back
            </h1>
            <p className="text-xs sm:text-sm text-brand-muted mt-1">
              Sign in to manage your itineraries and group expenses.
            </p>
          </div>

          {verificationEmail && (
            <div className="mb-6 rounded-xl border border-brand-orange/30 bg-brand-bg-soft p-4 text-xs font-medium text-brand-ink">
              Your email isn&apos;t verified yet.{" "}
              <Link
                href={`/verify-email?email=${encodeURIComponent(verificationEmail)}`}
                className="font-bold text-brand-orange underline"
              >
                Open verification page
              </Link>{" "}
              to resend the link.
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <NeuInput
              label="Email Address"
              icon={<Mail className="h-4 w-4" />}
              type="email"
              placeholder="name@domain.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
              autoFocus
            />

            <NeuInput
              label="Password"
              icon={<Lock className="h-4 w-4" />}
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={loading}
            />

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-2 text-brand-muted cursor-pointer">
                <input type="checkbox" className="rounded border-brand-ink/25 text-brand-orange focus:ring-brand-orange" />
                <span>Remember me</span>
              </label>
              <Link href="/forgot-password" className="font-semibold text-brand-orange hover:text-brand-accent-hover">
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              disabled={loading || !email.trim() || !password.trim()}
              className="w-full py-3 text-xs font-bold gap-2 mt-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Signing In...</span>
                </>
              ) : (
                <>
                  <span>Sign In to TripTally</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>

            <div className="relative my-6 text-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-brand-ink/10" />
              </div>
              <span className="relative bg-white px-3 text-[11px] font-bold uppercase tracking-wider text-brand-light">
                Or continue with
              </span>
            </div>

            <div ref={googleButtonRef} className="flex justify-center min-h-[40px]" />
          </form>

          <p className="mt-8 text-center text-xs text-brand-muted font-medium">
            Don&apos;t have an account?{" "}
            <Link href="/register" className="font-bold text-brand-orange hover:text-brand-accent-hover">
              Create an account
            </Link>
          </p>
        </motion.div>
      </div>

      <Toast toasts={toasts} onRemove={removeToast} />
    </>
  );
}
