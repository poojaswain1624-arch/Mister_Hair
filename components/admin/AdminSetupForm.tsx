"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import {
  CmsButton,
  CmsField,
  CmsInput,
} from "@/components/admin/ui/CmsControls";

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
      <div className="rounded-[12px] border border-[#DDE3E7] bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#0F4C5C] text-[13px] font-bold text-white">
            MH
          </span>
          <span className="text-[13px] font-semibold text-[#E36F47]">
            Initial admin setup
          </span>
        </div>

        <h1 className="mt-4 text-[24px] font-bold text-[#16232B]">
          Set Super Admin password
        </h1>
        <p className="mt-1.5 text-[14px] text-[#5B6B75]">
          One-time activation for your primary CMS admin account. Once saved, this page locks permanently.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-[8px] border border-[#C53030]/35 bg-[#C53030]/8 px-4 py-3 text-[13px] font-medium text-[#C53030]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <CmsField label="Super Admin email" htmlFor="setup-email" required>
            <CmsInput
              id="setup-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </CmsField>

          <CmsField label="Setup key (your AUTH_SECRET)" htmlFor="setup-key" required>
            <CmsInput
              id="setup-key"
              type="password"
              required
              value={setupKey}
              onChange={(e) => setSetupKey(e.target.value)}
              placeholder="Paste AUTH_SECRET from Vercel / .env.local"
            />
          </CmsField>

          <CmsField
            label="New password (min 10 chars)"
            htmlFor="setup-pass"
            required
          >
            <CmsInput
              id="setup-pass"
              type="password"
              required
              minLength={10}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </CmsField>

          <CmsField label="Confirm password" htmlFor="setup-confirm" required>
            <CmsInput
              id="setup-confirm"
              type="password"
              required
              minLength={10}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </CmsField>

          <CmsButton
            type="submit"
            variant="primary"
            disabled={loading}
            className="w-full"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{loading ? "Activating..." : "Activate Super Admin"}</span>
          </CmsButton>
        </form>

        <div className="mt-6 border-t border-[#DDE3E7] pt-4 text-center">
          <Link
            href="/admin/login"
            className="text-[13px] font-medium text-[#5B6B75] hover:text-[#0F4C5C]"
          >
            Already activated? Sign in →
          </Link>
        </div>
      </div>
    </div>
  );
}
