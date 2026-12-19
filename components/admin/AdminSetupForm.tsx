"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export function AdminSetupForm({ pendingEmail }: { pendingEmail: string }) {
  const router = useRouter();
  const [email, setEmail] = useState(pendingEmail);
  const [setupKey, setSetupKey] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 10) {
      setError("Choose a strong password with at least 10 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, setupKey, password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Setup failed.");
        return;
      }
      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error during setup.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-12">
      <div className="rounded-[28px] border border-[#1B1612]/12 bg-[#F3EBDF]/70 p-8 shadow-sm">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-[#A44E24]">
          INITIAL ADMIN SETUP
        </p>
        <h1 className="mt-2 font-display text-3xl font-medium text-[#1B1612]">
          Set Super Admin password
        </h1>
        <p className="mt-2 text-sm text-[#1B1612]/70">
          One-time activation for your primary CMS admin account. Once saved, this page locks permanently.
        </p>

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
              htmlFor="setup-email"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]"
            >
              Super Admin email
            </label>
            <input
              id="setup-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-3 text-sm text-[#1B1612]"
            />
          </div>

          <div>
            <label
              htmlFor="setup-key"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]"
            >
              Setup key (your AUTH_SECRET)
            </label>
            <input
              id="setup-key"
              type="password"
              required
              value={setupKey}
              onChange={(e) => setSetupKey(e.target.value)}
              placeholder="Paste AUTH_SECRET from Vercel / .env.local"
              className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-3 text-sm text-[#1B1612]"
            />
          </div>

          <div>
            <label
              htmlFor="setup-pass"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]"
            >
              New password (min 10 chars)
            </label>
            <input
              id="setup-pass"
              type="password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-3 text-sm text-[#1B1612]"
            />
          </div>

          <div>
            <label
              htmlFor="setup-confirm"
              className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]"
            >
              Confirm password
            </label>
            <input
              id="setup-confirm"
              type="password"
              required
              minLength={10}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="mt-1.5 w-full rounded-[14px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-3 text-sm text-[#1B1612]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 w-full rounded-full bg-[#1B1612] px-6 py-3.5 text-sm font-semibold text-[#FBF8F3] transition-colors hover:bg-[#A44E24] disabled:opacity-60"
          >
            {loading ? "Saving..." : "Activate Super Admin →"}
          </button>
        </form>

        <div className="mt-6 border-t border-[#1B1612]/10 pt-4 text-center">
          <Link href="/admin/login" className="text-xs text-[#1B1612]/65 hover:text-[#A44E24]">
            Already activated? Sign in →
          </Link>
        </div>
      </div>
    </div>
  );
}
