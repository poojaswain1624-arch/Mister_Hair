"use client";

import React, { useActionState, useEffect, useState } from "react";
import { siteData } from "@/data/site";
import {
  submitConsultationRequest,
  type ContactActionState,
} from "@/app/actions/contact";
import { MagneticButton } from "@/components/MagneticButton";

const initialState: ContactActionState = {
  status: "idle",
  message: "",
};

const CONCERNS = [
  "FUE Hair Transplant",
  "DHI Implanter",
  "Beard & Eyebrow Transplant",
  "PRP & Growth Factors",
  "Hair Fall Medical Therapy",
  "Trichoscopy Scalp Analysis",
  "Scar Repair Transplant",
  "Hair Loss in Women",
];

export function ContactForm() {
  const [state, formAction, isPending] = useActionState(
    submitConsultationRequest,
    initialState
  );
  const [utm, setUtm] = useState({
    utmSource: "",
    utmMedium: "",
    utmCampaign: "",
    utmTerm: "",
    utmContent: "",
    sourcePage: "/contact",
  });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setUtm({
      utmSource: params.get("utm_source") ?? "",
      utmMedium: params.get("utm_medium") ?? "",
      utmCampaign: params.get("utm_campaign") ?? "",
      utmTerm: params.get("utm_term") ?? "",
      utmContent: params.get("utm_content") ?? "",
      sourcePage: window.location.pathname || "/contact",
    });
  }, []);

  const todayIso = new Date().toISOString().split("T")[0];

  return (
    <form
      action={formAction}
      noValidate
      className="rounded-[28px] border border-[#1B1612]/12 bg-[#F3EBDF]/65 p-6 sm:p-10"
    >
      <input type="hidden" name="utmSource" value={utm.utmSource} />
      <input type="hidden" name="utmMedium" value={utm.utmMedium} />
      <input type="hidden" name="utmCampaign" value={utm.utmCampaign} />
      <input type="hidden" name="utmTerm" value={utm.utmTerm} />
      <input type="hidden" name="utmContent" value={utm.utmContent} />
      <input type="hidden" name="sourcePage" value={utm.sourcePage} />
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A44E24]">
          REQUEST APPOINTMENT
        </p>
        <h2 className="mt-2 font-display text-2xl font-medium text-[#1B1612] sm:text-3xl">
          Book a surgeon-reviewed consultation
        </h2>
        <p className="mt-2 text-sm text-[#1B1612]/70">
          Your details are handled confidentially. No automated sales calls.
        </p>
      </div>

      {state.status !== "idle" && (
        <div
          role="status"
          aria-live="polite"
          className={`mb-6 rounded-[18px] border p-4 text-sm ${
            state.status === "success"
              ? "border-[#A44E24]/30 bg-[#FBF8F3] text-[#1B1612]"
              : "border-red-700/30 bg-red-50 text-red-900"
          }`}
        >
          {state.message}
        </div>
      )}

      <div
        key={state.status === "success" ? `reset-${state.submittedAt}` : "fields"}
        className="grid gap-5 sm:grid-cols-2"
      >
        <div>
          <label
            htmlFor="contact-name"
            className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]"
          >
            Full name *
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            required
            autoComplete="name"
            defaultValue={state.values?.name ?? ""}
            placeholder="Your full name"
            className="mt-2 w-full rounded-[16px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-3.5 text-sm text-[#1B1612] placeholder:text-[#1B1612]/40"
          />
          {state.fieldErrors?.name && (
            <p className="mt-1.5 text-xs text-red-800">
              {state.fieldErrors.name}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]"
          >
            Email *
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            defaultValue={state.values?.email ?? ""}
            placeholder="you@example.com"
            className="mt-2 w-full rounded-[16px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-3.5 text-sm text-[#1B1612] placeholder:text-[#1B1612]/40"
          />
          {state.fieldErrors?.email && (
            <p className="mt-1.5 text-xs text-red-800">
              {state.fieldErrors.email}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-phone"
            className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]"
          >
            Phone / WhatsApp *
          </label>
          <input
            id="contact-phone"
            name="phone"
            type="tel"
            required
            autoComplete="tel"
            defaultValue={state.values?.phone ?? ""}
            placeholder="+91 73386 71338"
            className="mt-2 w-full rounded-[16px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-3.5 text-sm text-[#1B1612] placeholder:text-[#1B1612]/40"
          />
          {state.fieldErrors?.phone && (
            <p className="mt-1.5 text-xs text-red-800">
              {state.fieldErrors.phone}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-date"
            className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]"
          >
            Preferred date *
          </label>
          <input
            id="contact-date"
            name="date"
            type="date"
            min={todayIso}
            required
            defaultValue={state.values?.date ?? ""}
            className="mt-2 w-full rounded-[16px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-3.5 text-sm text-[#1B1612]"
          />
          {state.fieldErrors?.date && (
            <p className="mt-1.5 text-xs text-red-800">
              {state.fieldErrors.date}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-concern"
            className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]"
          >
            Primary concern *
          </label>
          <select
            id="contact-concern"
            name="concern"
            required
            defaultValue={state.values?.concern ?? ""}
            className="mt-2 w-full rounded-[16px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-3.5 text-sm text-[#1B1612]"
          >
            <option value="" disabled>
              Select treatment or concern
            </option>
            {CONCERNS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {state.fieldErrors?.concern && (
            <p className="mt-1.5 text-xs text-red-800">
              {state.fieldErrors.concern}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-clinic"
            className="block text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612]"
          >
            Preferred clinic *
          </label>
          <select
            id="contact-clinic"
            name="preferredClinic"
            required
            defaultValue={state.values?.preferredClinic ?? ""}
            className="mt-2 w-full rounded-[16px] border border-[#1B1612]/15 bg-[#FBF8F3] px-4 py-3.5 text-sm text-[#1B1612]"
          >
            <option value="" disabled>
              Choose a clinic location
            </option>
            {siteData.clinics.map((clinic) => (
              <option key={clinic.id} value={clinic.name}>
                {clinic.name}
              </option>
            ))}
          </select>
          {state.fieldErrors?.preferredClinic && (
            <p className="mt-1.5 text-xs text-red-800">
              {state.fieldErrors.preferredClinic}
            </p>
          )}
        </div>
      </div>

      <div className="mt-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <MagneticButton
          type="submit"
          disabled={isPending}
          className="bg-[#1B1612] px-8 py-4 text-sm font-semibold text-[#FBF8F3] hover:bg-[#A44E24] disabled:opacity-60"
        >
          {isPending ? "Submitting request..." : "Request consultation →"}
        </MagneticButton>
        <p className="text-xs text-[#1B1612]/65">
          Or call directly:{" "}
          <a
            href={siteData.contact.phoneHref}
            className="font-semibold text-[#A44E24] hover:underline"
          >
            {siteData.contact.phoneDisplay}
          </a>
        </p>
      </div>
    </form>
  );
}
