import { ContentStatus } from "@prisma/client";
import {
  siteData,
  type ClinicItem,
  type DoctorItem,
  type ResultCase,
  type TreatmentItem,
} from "@/data/site";
import {
  getResolvedClinics,
  getResolvedDoctors,
  getResolvedResults,
} from "@/lib/assets";
import { prisma } from "@/lib/prisma";
import { writeAuditLog } from "@/lib/rbac";
import { slugify } from "@/lib/sanitize";

function phoneToHref(phone: string): string {
  const cleaned = phone.replace(/[^+\d]/g, "");
  return cleaned ? `tel:${cleaned}` : siteData.contact.phoneHref;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item).trim()).filter(Boolean);
}

function asTreatmentSteps(value: unknown): { title: string; detail: string }[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const obj = item as Record<string, unknown>;
      const title = String(obj.title ?? "").trim();
      const detail = String(obj.detail ?? "").trim();
      if (!title && !detail) return null;
      return { title, detail };
    })
    .filter((item): item is { title: string; detail: string } => item !== null);
}

// -----------------------------------------------------------------------------
// PUBLIC READERS (with static fallback when DB is unreachable during build)
// -----------------------------------------------------------------------------

export async function getPublishedBranches(): Promise<
  (ClinicItem & { isRealPhoto: boolean })[]
> {
  try {
    const rows = await prisma.branch.findMany({
      where: { status: ContentStatus.PUBLISHED },
      orderBy: [{ isFlagship: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
    });
    if (rows.length === 0) return getResolvedClinics();
    return rows.map((row) => ({
      id: row.slug,
      name: row.name,
      city: row.city,
      isFlagship: row.isFlagship,
      address: row.address,
      phone: row.phone,
      phoneHref: phoneToHref(row.phone),
      directionsUrl: row.directionsUrl,
      hours: row.hours,
      suites: row.suites,
      image: row.imageUrl,
      imageAlt: row.imageAlt,
      isRealPhoto: row.isRealPhoto,
    }));
  } catch (err) {
    console.error("[clinic-service] Falling back to static clinics:", err);
    return getResolvedClinics();
  }
}

export async function getPublishedDoctors(): Promise<DoctorItem[]> {
  try {
    const rows = await prisma.doctor.findMany({
      where: {
        status: ContentStatus.PUBLISHED,
        credentialsVerified: true,
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
    if (rows.length === 0) return getResolvedDoctors();
    return rows.map((row) => ({
      id: row.slug,
      name: row.displayName?.trim() || row.name,
      role: row.role,
      qualification: row.qualification,
      registrationNumber: row.registrationNumber,
      yearsExperience: row.yearsExperience,
      clinic: row.primaryClinicLabel,
      focus: row.focus,
      bio: row.bio,
      image: row.imageUrl,
      imageAlt: row.imageAlt,
    }));
  } catch (err) {
    console.error("[clinic-service] Falling back to static doctors:", err);
    return getResolvedDoctors();
  }
}

export async function getPublishedTreatments(): Promise<TreatmentItem[]> {
  try {
    const rows = await prisma.service.findMany({
      where: { status: ContentStatus.PUBLISHED },
      include: {
        faqs: {
          include: { faq: true },
          orderBy: { sortOrder: "asc" },
        },
      },
      orderBy: [{ sortOrder: "asc" }, { number: "asc" }],
    });
    if (rows.length === 0) return siteData.treatments;
    return rows.map((row) => ({
      slug: row.slug,
      number: row.number,
      category: row.category,
      title: row.title,
      shortDescription: row.shortDescription,
      sessionsDowntime: row.sessionsDowntime,
      image: row.imageUrl,
      imageAlt: row.imageAlt,
      overview: row.overview,
      protocolNote: row.protocolNote,
      candidacy: asStringArray(row.candidacy),
      steps: asTreatmentSteps(row.steps),
      recovery: row.recovery,
      faq: row.faqs
        .filter((assoc) => assoc.faq.status === ContentStatus.PUBLISHED)
        .map((assoc) => ({
          q: assoc.faq.question,
          a: assoc.faq.answer,
        })),
    }));
  } catch (err) {
    console.error("[clinic-service] Falling back to static treatments:", err);
    return siteData.treatments;
  }
}

export async function getPublishedTreatmentBySlug(
  slug: string
): Promise<TreatmentItem | null> {
  const list = await getPublishedTreatments();
  return list.find((t) => t.slug === slug) ?? null;
}

export async function getPublishedResults(): Promise<ResultCase[]> {
  try {
    const rows = await prisma.resultCase.findMany({
      where: {
        status: ContentStatus.PUBLISHED,
        consentVerified: true,
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    });
    if (rows.length === 0) return getResolvedResults();
    return rows.map((row) => ({
      id: row.code,
      procedure: row.procedure,
      monthsSinceSurgery: row.monthsSinceSurgery,
      grafts: row.grafts,
      doctor: row.doctorName,
      note: row.note,
      beforeImage: row.beforeImageUrl,
      afterImage: row.afterImageUrl,
      beforeAlt: row.beforeAlt,
      afterAlt: row.afterAlt,
    }));
  } catch (err) {
    console.error("[clinic-service] Falling back to static results:", err);
    return getResolvedResults();
  }
}

// -----------------------------------------------------------------------------
// ADMIN CRUD HELPERS
// -----------------------------------------------------------------------------

export interface SaveBranchInput {
  id?: string;
  name: string;
  slug?: string;
  city: string;
  state: string;
  country?: string;
  isFlagship?: boolean;
  address: string;
  phone: string;
  email?: string | null;
  directionsUrl: string;
  hours: string;
  suites: string;
  imageUrl: string;
  imageAlt: string;
  isRealPhoto?: boolean;
  sortOrder?: number;
  status: ContentStatus;
}

export async function listAdminBranches() {
  return prisma.branch.findMany({
    orderBy: [{ isFlagship: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
    include: {
      _count: { select: { doctors: true, services: true } },
    },
  });
}

export async function listAdminBranchOptions() {
  return prisma.branch.findMany({
    orderBy: [{ isFlagship: "desc" }, { sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true },
  });
}

export async function saveAdminBranch(input: SaveBranchInput, adminId: string) {
  const cleanSlug = slugify(input.slug || input.name) || `branch-${Date.now()}`;
  const isPublishing = input.status === ContentStatus.PUBLISHED;

  const existing = input.id
    ? await prisma.branch.findUnique({ where: { id: input.id } })
    : null;

  const duplicate = await prisma.branch.findFirst({
    where: {
      slug: cleanSlug,
      ...(existing ? { id: { not: existing.id } } : {}),
    },
    select: { id: true },
  });
  if (duplicate) {
    throw new Error("A branch with this slug already exists.");
  }

  const data = {
    slug: cleanSlug,
    name: input.name.trim(),
    city: input.city.trim(),
    state: input.state.trim() || "Karnataka",
    country: input.country?.trim() || "India",
    isFlagship: Boolean(input.isFlagship),
    address: input.address.trim(),
    phone: input.phone.trim(),
    email: input.email?.trim() || null,
    directionsUrl: input.directionsUrl.trim(),
    hours: input.hours.trim(),
    suites: input.suites.trim(),
    imageUrl: input.imageUrl.trim() || "/assets/clinics-01.webp",
    imageAlt: input.imageAlt.trim() || `${input.name.trim()} clinic`,
    isRealPhoto: Boolean(input.isRealPhoto),
    sortOrder: Number.isFinite(input.sortOrder) ? Number(input.sortOrder) : 0,
    status: input.status,
    publishedAt: isPublishing ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null,
    updatedById: adminId,
  };

  const saved = existing
    ? await prisma.branch.update({ where: { id: existing.id }, data })
    : await prisma.branch.create({
        data: {
          ...data,
          createdById: adminId,
        },
      });

  await writeAuditLog({
    userId: adminId,
    action: existing ? "branch.update" : "branch.create",
    entityType: "branch",
    entityId: saved.id,
    summary: `${existing ? "Updated" : "Created"} clinic branch "${saved.name}" (${saved.status})`,
  });

  return saved;
}

export async function deleteAdminBranch(id: string, adminId: string) {
  const existing = await prisma.branch.findUnique({ where: { id } });
  if (!existing) throw new Error("NOT_FOUND");
  await prisma.branch.delete({ where: { id } });
  await writeAuditLog({
    userId: adminId,
    action: "branch.delete",
    entityType: "branch",
    entityId: id,
    summary: `Deleted clinic branch "${existing.name}"`,
  });
}

export interface SaveDoctorInput {
  id?: string;
  name: string;
  displayName?: string | null;
  slug?: string;
  role: string;
  qualification: string;
  registrationNumber: string;
  yearsExperience: string;
  primaryClinicLabel: string;
  focus: string;
  bio: string;
  imageUrl: string;
  imageAlt: string;
  credentialsVerified: boolean;
  sortOrder?: number;
  status: ContentStatus;
  branchIds?: string[];
  serviceIds?: string[];
}

export async function listAdminDoctors() {
  return prisma.doctor.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      branches: { include: { branch: { select: { id: true, name: true } } } },
      services: { include: { service: { select: { id: true, title: true } } } },
    },
  });
}

export async function listAdminDoctorOptions() {
  return prisma.doctor.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true },
  });
}

export async function saveAdminDoctor(input: SaveDoctorInput, adminId: string) {
  if (input.status === ContentStatus.PUBLISHED && !input.credentialsVerified) {
    throw new Error(
      "Credentials verification checkbox must be confirmed before publishing a doctor profile."
    );
  }

  const cleanSlug = slugify(input.slug || input.name) || `doctor-${Date.now()}`;
  const isPublishing = input.status === ContentStatus.PUBLISHED;
  const existing = input.id
    ? await prisma.doctor.findUnique({ where: { id: input.id } })
    : null;

  const duplicate = await prisma.doctor.findFirst({
    where: {
      slug: cleanSlug,
      ...(existing ? { id: { not: existing.id } } : {}),
    },
    select: { id: true },
  });
  if (duplicate) {
    throw new Error("A doctor with this slug already exists.");
  }

  const data = {
    slug: cleanSlug,
    name: input.name.trim(),
    displayName: input.displayName?.trim() || input.name.trim(),
    role: input.role.trim(),
    qualification: input.qualification.trim(),
    registrationNumber: input.registrationNumber.trim(),
    yearsExperience: input.yearsExperience.trim(),
    primaryClinicLabel: input.primaryClinicLabel.trim(),
    focus: input.focus.trim(),
    bio: input.bio.trim(),
    imageUrl: input.imageUrl.trim() || "/assets/real/doctor-1.webp",
    imageAlt: input.imageAlt.trim() || `${input.name.trim()}, ${input.role.trim()}`,
    credentialsVerified: Boolean(input.credentialsVerified),
    sortOrder: Number.isFinite(input.sortOrder) ? Number(input.sortOrder) : 0,
    status: input.status,
    publishedAt: isPublishing ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null,
    updatedById: adminId,
  };

  const saved = await prisma.$transaction(async (tx) => {
    const doc = existing
      ? await tx.doctor.update({ where: { id: existing.id }, data })
      : await tx.doctor.create({
          data: {
            ...data,
            createdById: adminId,
          },
        });

    if (Array.isArray(input.branchIds)) {
      await tx.doctorBranch.deleteMany({ where: { doctorId: doc.id } });
      if (input.branchIds.length > 0) {
        await tx.doctorBranch.createMany({
          data: input.branchIds.map((branchId) => ({ doctorId: doc.id, branchId })),
          skipDuplicates: true,
        });
      }
    }

    if (Array.isArray(input.serviceIds)) {
      await tx.doctorService.deleteMany({ where: { doctorId: doc.id } });
      if (input.serviceIds.length > 0) {
        await tx.doctorService.createMany({
          data: input.serviceIds.map((serviceId) => ({ doctorId: doc.id, serviceId })),
          skipDuplicates: true,
        });
      }
    }

    return tx.doctor.findUniqueOrThrow({
      where: { id: doc.id },
      include: {
        branches: { include: { branch: { select: { id: true, name: true } } } },
        services: { include: { service: { select: { id: true, title: true } } } },
      },
    });
  });

  await writeAuditLog({
    userId: adminId,
    action: existing ? "doctor.update" : "doctor.create",
    entityType: "doctor",
    entityId: saved.id,
    summary: `${existing ? "Updated" : "Created"} doctor "${saved.name}" (${saved.status})`,
  });

  return saved;
}

export async function deleteAdminDoctor(id: string, adminId: string) {
  const existing = await prisma.doctor.findUnique({ where: { id } });
  if (!existing) throw new Error("NOT_FOUND");
  await prisma.doctor.delete({ where: { id } });
  await writeAuditLog({
    userId: adminId,
    action: "doctor.delete",
    entityType: "doctor",
    entityId: id,
    summary: `Deleted doctor "${existing.name}"`,
  });
}

export interface SaveTreatmentInput {
  id?: string;
  slug?: string;
  number: string;
  category: string;
  title: string;
  shortDescription: string;
  sessionsDowntime: string;
  imageUrl: string;
  imageAlt: string;
  overview: string;
  protocolNote: string;
  candidacy: string[];
  steps: { title: string; detail: string }[];
  recovery: string;
  faq: { q: string; a: string }[];
  sortOrder?: number;
  status: ContentStatus;
}

export async function listAdminTreatments() {
  return prisma.service.findMany({
    orderBy: [{ sortOrder: "asc" }, { number: "asc" }],
    include: {
      faqs: {
        include: { faq: true },
        orderBy: { sortOrder: "asc" },
      },
      _count: { select: { doctors: true, branches: true } },
    },
  });
}

export async function listAdminTreatmentOptions() {
  return prisma.service.findMany({
    orderBy: [{ sortOrder: "asc" }, { number: "asc" }],
    select: { id: true, title: true },
  });
}

export async function saveAdminTreatment(input: SaveTreatmentInput, adminId: string) {
  const cleanSlug = slugify(input.slug || input.title) || `treatment-${Date.now()}`;
  const isPublishing = input.status === ContentStatus.PUBLISHED;
  const existing = input.id
    ? await prisma.service.findUnique({ where: { id: input.id } })
    : null;

  const duplicate = await prisma.service.findFirst({
    where: {
      slug: cleanSlug,
      ...(existing ? { id: { not: existing.id } } : {}),
    },
    select: { id: true },
  });
  if (duplicate) {
    throw new Error("A treatment with this slug already exists.");
  }

  const candidacyClean = input.candidacy.map((c) => c.trim()).filter(Boolean);
  const stepsClean = input.steps
    .map((s) => ({ title: s.title.trim(), detail: s.detail.trim() }))
    .filter((s) => s.title || s.detail);
  const faqClean = input.faq
    .map((f) => ({ q: f.q.trim(), a: f.a.trim() }))
    .filter((f) => f.q && f.a);

  const data = {
    slug: cleanSlug,
    number: input.number.trim() || "01",
    category: input.category.trim(),
    title: input.title.trim(),
    shortDescription: input.shortDescription.trim(),
    sessionsDowntime: input.sessionsDowntime.trim(),
    imageUrl: input.imageUrl.trim() || "/assets/treatment-01.webp",
    imageAlt: input.imageAlt.trim() || input.title.trim(),
    overview: input.overview.trim(),
    protocolNote: input.protocolNote.trim(),
    candidacy: candidacyClean,
    steps: stepsClean,
    recovery: input.recovery.trim(),
    sortOrder: Number.isFinite(input.sortOrder) ? Number(input.sortOrder) : 0,
    status: input.status,
    publishedAt: isPublishing ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null,
    updatedById: adminId,
  };

  const saved = await prisma.$transaction(async (tx) => {
    const srv = existing
      ? await tx.service.update({ where: { id: existing.id }, data })
      : await tx.service.create({
          data: {
            ...data,
            createdById: adminId,
          },
        });

    const existingAssocs = await tx.fAQAssociation.findMany({
      where: { serviceId: srv.id },
      select: { faqId: true },
    });
    const oldFaqIds = existingAssocs.map((a) => a.faqId);
    await tx.fAQAssociation.deleteMany({ where: { serviceId: srv.id } });
    if (oldFaqIds.length > 0) {
      await tx.fAQ.deleteMany({ where: { id: { in: oldFaqIds } } });
    }

    if (faqClean.length > 0) {
      const createdFaqs = await Promise.all(
        faqClean.map((item, i) =>
          tx.fAQ.create({
            data: {
              question: item.q,
              answer: item.a,
              sortOrder: i + 1,
              status: ContentStatus.PUBLISHED,
            },
            select: { id: true },
          })
        )
      );
      await tx.fAQAssociation.createMany({
        data: createdFaqs.map((createdFaq, i) => ({
          faqId: createdFaq.id,
          serviceId: srv.id,
          sortOrder: i + 1,
        })),
      });
    }

    return tx.service.findUniqueOrThrow({
      where: { id: srv.id },
      include: {
        faqs: { include: { faq: true }, orderBy: { sortOrder: "asc" } },
        _count: { select: { doctors: true, branches: true } },
      },
    });
  });

  await writeAuditLog({
    userId: adminId,
    action: existing ? "service.update" : "service.create",
    entityType: "service",
    entityId: saved.id,
    summary: `${existing ? "Updated" : "Created"} treatment "${saved.title}" (${saved.status})`,
  });

  return saved;
}

export async function deleteAdminTreatment(id: string, adminId: string) {
  const existing = await prisma.service.findUnique({ where: { id } });
  if (!existing) throw new Error("NOT_FOUND");
  await prisma.service.delete({ where: { id } });
  await writeAuditLog({
    userId: adminId,
    action: "service.delete",
    entityType: "service",
    entityId: id,
    summary: `Deleted treatment "${existing.title}"`,
  });
}

export interface SaveResultInput {
  id?: string;
  code: string;
  procedure: string;
  monthsSinceSurgery: string;
  grafts: string;
  doctorName: string;
  doctorId?: string | null;
  serviceId?: string | null;
  note: string;
  beforeImageUrl: string;
  afterImageUrl: string;
  beforeAlt: string;
  afterAlt: string;
  consentVerified: boolean;
  consentRef?: string | null;
  sortOrder?: number;
  status: ContentStatus;
}

export async function listAdminResults() {
  return prisma.resultCase.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    include: {
      doctor: { select: { id: true, name: true } },
      service: { select: { id: true, title: true } },
    },
  });
}

export async function saveAdminResult(input: SaveResultInput, adminId: string) {
  if (input.status === ContentStatus.PUBLISHED && !input.consentVerified) {
    throw new Error(
      "Written patient consent verification is required before publishing any before/after result."
    );
  }

  const cleanCode = slugify(input.code || input.procedure) || `case-${Date.now()}`;
  const isPublishing = input.status === ContentStatus.PUBLISHED;
  const existing = input.id
    ? await prisma.resultCase.findUnique({ where: { id: input.id } })
    : null;

  const duplicate = await prisma.resultCase.findFirst({
    where: {
      code: cleanCode,
      ...(existing ? { id: { not: existing.id } } : {}),
    },
    select: { id: true },
  });
  if (duplicate) {
    throw new Error("A case with this code already exists.");
  }

  const data = {
    code: cleanCode,
    procedure: input.procedure.trim(),
    monthsSinceSurgery: input.monthsSinceSurgery.trim(),
    grafts: input.grafts.trim(),
    doctorName: input.doctorName.trim() || "Mister Hair Surgical Team",
    doctorId: input.doctorId || null,
    serviceId: input.serviceId || null,
    note: input.note.trim(),
    beforeImageUrl: input.beforeImageUrl.trim(),
    afterImageUrl: input.afterImageUrl.trim(),
    beforeAlt: input.beforeAlt.trim(),
    afterAlt: input.afterAlt.trim(),
    consentVerified: Boolean(input.consentVerified),
    consentRef: input.consentRef?.trim() || null,
    sortOrder: Number.isFinite(input.sortOrder) ? Number(input.sortOrder) : 0,
    status: input.status,
    publishedAt: isPublishing ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null,
    updatedById: adminId,
  };

  const saved = existing
    ? await prisma.resultCase.update({
        where: { id: existing.id },
        data,
        include: {
          doctor: { select: { id: true, name: true } },
          service: { select: { id: true, title: true } },
        },
      })
    : await prisma.resultCase.create({
        data: {
          ...data,
          createdById: adminId,
        },
        include: {
          doctor: { select: { id: true, name: true } },
          service: { select: { id: true, title: true } },
        },
      });

  await writeAuditLog({
    userId: adminId,
    action: existing ? "result.update" : "result.create",
    entityType: "result_case",
    entityId: saved.id,
    summary: `${existing ? "Updated" : "Created"} result case "${saved.code}" (${saved.status})`,
  });

  return saved;
}

export async function deleteAdminResult(id: string, adminId: string) {
  const existing = await prisma.resultCase.findUnique({ where: { id } });
  if (!existing) throw new Error("NOT_FOUND");
  await prisma.resultCase.delete({ where: { id } });
  await writeAuditLog({
    userId: adminId,
    action: "result.delete",
    entityType: "result_case",
    entityId: id,
    summary: `Deleted result case "${existing.code}"`,
  });
}
