"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { siteData, type ClinicItem } from "@/data/site";
import { RevealOnScroll } from "@/components/RevealOnScroll";

type ClinicWithFlag = ClinicItem & { isRealPhoto?: boolean };

export function ClinicsSection({
  clinics = siteData.clinics.slice(0, 5),
}: {
  clinics?: ClinicWithFlag[];
}) {
  const featuredClinics = clinics.slice(0, 5);
  const [selectedId, setSelectedId] = useState(featuredClinics[0].id);
  const activeClinic: ClinicWithFlag =
    featuredClinics.find((c) => c.id === selectedId) ?? featuredClinics[0];

  return (
    <section className="bg-[#1B1612] py-24 text-[#FBF8F3] sm:py-32">
      <div className="mx-auto max-w-7xl px-6 sm:px-8">
        <RevealOnScroll className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <div data-reveal className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E7B58C]">
              OUR CLINICS
            </p>
            <h2 className="mt-3 font-display text-3xl font-medium text-[#FBF8F3] sm:text-4xl lg:text-5xl">
              Quiet architectural suites designed for clinical calm.
            </h2>
          </div>
          <Link
            data-reveal
            href="/clinics"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#E7B58C] hover:underline underline-offset-4"
          >
            Explore all 12 clinics <span aria-hidden="true">→</span>
          </Link>
        </RevealOnScroll>

        <div className="mt-14 grid gap-8 lg:grid-cols-12">
          {/* Left: Featured clinic card */}
          <div className="lg:col-span-7">
            <AnimatePresence mode="wait">
              <motion.article
                key={activeClinic.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.45, ease: "easeInOut" }}
                className="overflow-hidden rounded-[28px] border border-[#E7B58C]/20 bg-[#251E19] p-5 sm:p-6"
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[20px] bg-[#120D0A]">
                  {activeClinic.isRealPhoto ? (
                    <Image
                      src={activeClinic.image}
                      alt={activeClinic.imageAlt}
                      fill
                      sizes="(max-width: 1024px) 100vw, 58vw"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center border border-dashed border-[#E7B58C]/25 p-6 text-center">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E7B58C]">
                        [REAL PHOTO NEEDED]
                      </p>
                      <p className="mt-2 font-display text-lg font-medium text-[#FBF8F3]">
                        {activeClinic.name}
                      </p>
                      <p className="mt-1 text-xs text-[#FBF8F3]/60">
                        Clinic interior & reception photo pending
                      </p>
                    </div>
                  )}
                  <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                    {activeClinic.isFlagship && (
                      <span className="rounded-full bg-[#A44E24] px-3.5 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#FBF8F3]">
                        Flagship
                      </span>
                    )}
                    <span className="rounded-full border border-[#E7B58C]/35 bg-[#1B1612]/80 px-3.5 py-1 text-xs font-medium text-[#E7B58C] backdrop-blur-sm">
                      {activeClinic.hours}
                    </span>
                  </div>
                </div>

                <div className="mt-6">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#E7B58C]">
                    {activeClinic.city}
                  </p>
                  <h3 className="mt-1.5 font-display text-2xl font-medium text-[#FBF8F3] sm:text-3xl">
                    {activeClinic.name}
                  </h3>
                  <p className="mt-2 text-sm text-[#FBF8F3]/75">
                    {activeClinic.address}
                  </p>
                  <p className="mt-1 text-xs text-[#E7B58C]/85">
                    {activeClinic.suites}
                  </p>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <a
                      href={activeClinic.phoneHref}
                      className="inline-flex items-center gap-2 rounded-full bg-[#A44E24] px-5 py-2.5 text-sm font-semibold text-[#FBF8F3] transition-colors hover:bg-[#E7B58C] hover:text-[#1B1612]"
                    >
                      Call {activeClinic.phone}
                    </a>
                    <a
                      href={activeClinic.directionsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-full border border-[#E7B58C]/35 px-5 py-2.5 text-sm font-semibold text-[#FBF8F3] transition-colors hover:border-[#E7B58C] hover:bg-[#E7B58C]/10"
                    >
                      Directions ↗
                    </a>
                  </div>
                </div>
              </motion.article>
            </AnimatePresence>
          </div>

          {/* Right: Clinic list selector */}
          <div className="flex flex-col justify-between gap-3 lg:col-span-5">
            {featuredClinics.map((clinic) => {
              const isSelected = clinic.id === activeClinic.id;
              return (
                <button
                  key={clinic.id}
                  type="button"
                  onClick={() => setSelectedId(clinic.id)}
                  aria-pressed={isSelected}
                  className={`flex w-full items-center justify-between gap-4 rounded-[20px] border p-5 text-left transition-all duration-300 ${
                    isSelected
                      ? "border-[#E7B58C]/60 bg-[#2B221C] shadow-lg"
                      : "border-[#FBF8F3]/10 bg-[#221B16]/60 hover:border-[#E7B58C]/30 hover:bg-[#251E19]"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E7B58C]">
                        {clinic.city}
                      </span>
                      {clinic.isFlagship && (
                        <span className="rounded-full bg-[#A44E24]/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#E7B58C]">
                          Flagship
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-display text-lg font-medium text-[#FBF8F3]">
                      {clinic.name}
                    </p>
                    <p className="mt-1 text-xs text-[#FBF8F3]/65">
                      {clinic.hours}
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isSelected
                        ? "border-[#E7B58C] bg-[#A44E24] text-[#FBF8F3]"
                        : "border-[#FBF8F3]/20 text-[#FBF8F3]/60"
                    }`}
                  >
                    →
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
