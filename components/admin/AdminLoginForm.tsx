"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import {
  CmsButton,
  CmsField,
  CmsInput,
} from "@/components/admin/ui/CmsControls";

export function AdminLoginForm({
  hasPendingSetup,
  defaultEmail,
  initialError,
}: {
  hasPendingSetup: boolean;
  defaultEmail?: string;
  initialError?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(initialError ?? "");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as { error?: string; needsSetup?: boolean };
      if (!res.ok) {
        if (data.needsSetup) {
          router.push(`/admin/setup?email=${encodeURIComponent(email)}`);
          return;
        }
        setError(data.error || "Sign-in failed.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <div className="rounded-[12px] border border-[#DDE3E7] bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#0F4C5C] text-[13px] font-bold text-white">
            MH
          </span>
          <span className="text-[13px] font-semibold text-[#E36F47]">
            Mister Hair CMS
          </span>
        </div>

        <h1 className="mt-4 text-[24px] font-bold text-[#16232B]">
          Staff sign in
        </h1>
        <p className="mt-1.5 text-[14px] text-[#5B6B75]">
          Manage treatments, doctors, branches, articles, SEO metadata, and media for misterhair.in.
        </p>

        {hasPendingSetup && (
          <div className="mt-5 rounded-[8px] border border-[#B7791F]/30 bg-[#B7791F]/10 p-4 text-[13px] leading-relaxed text-[#16232B]">
            <p className="font-semibold text-[#B7791F]">
              First-time Super Admin setup pending
            </p>
            <p className="mt-1 text-[#5B6B75]">
              Set your initial password before signing in.
            </p>
            <Link
              href="/admin/setup"
              className="mt-2 inline-block font-semibold text-[#0F4C5C] underline underline-offset-4"
            >
              Complete first-time password setup →
            </Link>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-[8px] border border-[#C53030]/35 bg-[#C53030]/8 px-4 py-3 text-[13px] font-medium text-[#C53030]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <CmsField label="Work email" htmlFor="login-email" required>
            <CmsInput
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@misterhair.in"
            />
          </CmsField>

          <CmsField label="Password" htmlFor="login-password" required>
            <div className="relative">
              <CmsInput
                id="login-password"
                type={showPassword ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-[#5B6B75] hover:bg-[#F6F8F9] hover:text-[#16232B]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </CmsField>

          <CmsButton
            type="submit"
            variant="primary"
            disabled={loading}
            className="w-full"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{loading ? "Signing in..." : "Sign in to CMS"}</span>
          </CmsButton>
        </form>

        <div className="mt-6 border-t border-[#DDE3E7] pt-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#5B6B75] hover:text-[#0F4C5C]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to misterhair.in</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
