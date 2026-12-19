"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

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
      <div className="rounded-[28px] border border-[#1B1612]/12 bg-[#F3EBDF]/70 p-8 shadow-sm">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A44E24]">
          MISTER HAIR CMS
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium text-[#1B1612]">
          Staff sign in
        </h1>
        <p className="mt-2 text-sm text-[#1B1612]/70">
          Manage articles, categories, SEO metadata, and media for misterhair.in.
        </p>

        {hasPendingSetup && (
          <div className="mt-5 rounded-[16px] border border-[#A44E24]/30 bg-[#FBF8F3] p-4 text-xs leading-relaxed text-[#1B1612]">
            <p className="font-semibold text-[#A44E24]">
              First-time Super Admin setup pending
            </p>
            <p className="mt-1 text-[#1B1612]/75">
              Set your initial password before signing in.
            </p>
            <Link
              href="/admin/setup"
              className="mt-2 inline-block font-semibold text-[#A44E24] underline underline-offset-4"
            >
              Complete first-time password setup →
            </Link>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-[14px] border border-red-700/30 bg-red-50 px-4 py-3 text-xs font-medium text-red-900"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]"
            >
              Work email
            </label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@misterhair.in"
              className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-3 text-sm text-[#1B1612]"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]"
            >
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-3 text-sm text-[#1B1612]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-full bg-[#1B1612] px-6 py-3.5 text-sm font-semibold text-[#FBF8F3] transition-colors hover:bg-[#A44E24] disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in to CMS →"}
          </button>
        </form>

        <div className="mt-6 border-t border-[#1B1612]/10 pt-4 text-center">
          <Link href="/" className="text-xs text-[#1B1612]/65 hover:text-[#A44E24]">
            ← Return to misterhair.in
          </Link>
        </div>
      </div>
    </div>
  );
}
