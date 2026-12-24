export type PageBlockType =
  | "hero"
  | "rich_text"
  | "treatments"
  | "doctors"
  | "branches"
  | "results"
  | "testimonials"
  | "faq"
  | "cta";

export interface HeroBlockData {
  eyebrow: string;
  title: string;
  description: string;
  primaryCtaLabel: string;
  primaryCtaHref: string;
  secondaryCtaLabel: string;
  secondaryCtaHref: string;
  imageUrl: string;
  imageAlt: string;
  theme: "light" | "dark";
}

export interface RichTextBlockData {
  eyebrow: string;
  heading: string;
  html: string;
}

export interface CollectionBlockData {
  eyebrow: string;
  heading: string;
  description: string;
  limit: number; // 0 = show all
}

export interface FaqBlockData {
  eyebrow: string;
  heading: string;
  description: string;
  items: { q: string; a: string }[];
}

export interface CtaBlockData {
  eyebrow: string;
  heading: string;
  description: string;
  primaryLabel: string;
  primaryHref: string;
  showCallButton: boolean;
  theme: "dark" | "sand";
}

export type PageBlock =
  | { id: string; type: "hero"; visible: boolean; data: HeroBlockData }
  | { id: string; type: "rich_text"; visible: boolean; data: RichTextBlockData }
  | { id: string; type: "treatments"; visible: boolean; data: CollectionBlockData }
  | { id: string; type: "doctors"; visible: boolean; data: CollectionBlockData }
  | { id: string; type: "branches"; visible: boolean; data: CollectionBlockData }
  | { id: string; type: "results"; visible: boolean; data: CollectionBlockData }
  | { id: string; type: "testimonials"; visible: boolean; data: CollectionBlockData }
  | { id: string; type: "faq"; visible: boolean; data: FaqBlockData }
  | { id: string; type: "cta"; visible: boolean; data: CtaBlockData };

export const BLOCK_CATALOG: {
  type: PageBlockType;
  label: string;
  summary: string;
}[] = [
  {
    type: "hero",
    label: "Hero Banner",
    summary: "Headline, intro copy, CTA buttons, and optional photo.",
  },
  {
    type: "rich_text",
    label: "Rich Text",
    summary: "Custom formatted headings, paragraphs, bullets, and links.",
  },
  {
    type: "treatments",
    label: "Treatments",
    summary: "Live published treatment cards from your clinic CMS.",
  },
  {
    type: "doctors",
    label: "Doctors",
    summary: "Credential-verified surgeons and trichologists.",
  },
  {
    type: "branches",
    label: "Clinic Branches",
    summary: "Clinic addresses, hours, directions, and phone numbers.",
  },
  {
    type: "results",
    label: "Before & After Results",
    summary: "Consent-verified patient comparison gallery.",
  },
  {
    type: "testimonials",
    label: "Testimonials",
    summary: "Consent-verified patient reviews and ratings.",
  },
  {
    type: "faq",
    label: "FAQ Accordion",
    summary: "Expandable patient questions and clinical answers.",
  },
  {
    type: "cta",
    label: "Consultation CTA",
    summary: "Call-to-action banner linking to booking and clinic phone.",
  },
];

function makeBlockId(): string {
  return `blk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function createDefaultBlock(type: PageBlockType): PageBlock {
  const id = makeBlockId();
  switch (type) {
    case "hero":
      return {
        id,
        type: "hero",
        visible: true,
        data: {
          eyebrow: "SURGEON-LED HAIR RESTORATION",
          title: "Natural hairline design backed by digital trichoscopy.",
          description:
            "Consult directly with our surgical team in Bengaluru or Hyderabad for an objective donor density scan and personalised treatment plan.",
          primaryCtaLabel: "Book a consultation",
          primaryCtaHref: "/contact",
          secondaryCtaLabel: "Explore treatments",
          secondaryCtaHref: "/treatments",
          imageUrl: "/assets/hero-stock.webp",
          imageAlt: "Mister Hair clinical consultation suite",
          theme: "light",
        },
      };
    case "rich_text":
      return {
        id,
        type: "rich_text",
        visible: true,
        data: {
          eyebrow: "CLINICAL OVERVIEW",
          heading: "What makes our protocol different",
          html: "<p>Every consultation begins with microscopic scalp mapping to measure follicular density, miniaturisation, and donor capacity before recommending any surgical or medical plan.</p><ul><li>Surgeon-performed extraction and implantation</li><li>Sterile, temperature-controlled graft holding</li><li>Structured 12-month post-procedure follow-up</li></ul>",
        },
      };
    case "treatments":
      return {
        id,
        type: "treatments",
        visible: true,
        data: {
          eyebrow: "CLINICAL PATHWAYS",
          heading: "Treatments tailored to your hair profile",
          description:
            "Explore surgical FUE/DHI transplantation and non-surgical regenerative therapies.",
          limit: 4,
        },
      };
    case "doctors":
      return {
        id,
        type: "doctors",
        visible: true,
        data: {
          eyebrow: "SURGICAL TEAM",
          heading: "Consult with credentialed specialists",
          description:
            "Every plan is designed and reviewed directly by our registered hair restoration surgeons.",
          limit: 3,
        },
      };
    case "branches":
      return {
        id,
        type: "branches",
        visible: true,
        data: {
          eyebrow: "CLINIC LOCATIONS",
          heading: "Visit a Mister Hair clinic near you",
          description:
            "Walk in for private digital trichoscopy and surgeon evaluation.",
          limit: 4,
        },
      };
    case "results":
      return {
        id,
        type: "results",
        visible: true,
        data: {
          eyebrow: "PATIENT OUTCOMES",
          heading: "Consent-verified clinical results",
          description:
            "Unedited before-and-after documentation photographed under consistent lighting.",
          limit: 2,
        },
      };
    case "testimonials":
      return {
        id,
        type: "testimonials",
        visible: true,
        data: {
          eyebrow: "PATIENT STORIES",
          heading: "What patients say after treatment",
          description:
            "Verified reflections shared with written patient consent.",
          limit: 3,
        },
      };
    case "faq":
      return {
        id,
        type: "faq",
        visible: true,
        data: {
          eyebrow: "FREQUENT QUESTIONS",
          heading: "Common questions before your visit",
          description:
            "Clear answers about assessment, procedure comfort, recovery, and timelines.",
          items: [
            {
              q: "Do I need a trichoscopy scan before getting a graft estimate?",
              a: "Yes. Digital trichoscopy measures your real donor follicle density and shaft thickness so any graft plan is medically safe and realistic.",
            },
            {
              q: "How soon can I return to office work after FUE or DHI?",
              a: "Most patients return to desk work within 3 to 5 days, following simple post-procedure wash and sun-protection instructions.",
            },
          ],
        },
      };
    case "cta":
      return {
        id,
        type: "cta",
        visible: true,
        data: {
          eyebrow: "PRIVATE ASSESSMENT",
          heading: "Ready for an honest, doctor-led scalp evaluation?",
          description:
            "Schedule an in-clinic trichoscopy appointment with our clinical coordination desk.",
          primaryLabel: "Book your consultation",
          primaryHref: "/contact",
          showCallButton: true,
          theme: "dark",
        },
      };
  }
}

export function normalizeBlocks(raw: unknown): PageBlock[] {
  if (!Array.isArray(raw)) return [];
  const validTypes = new Set<PageBlockType>(BLOCK_CATALOG.map((b) => b.type));
  const out: PageBlock[] = [];

  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const type = rec.type as PageBlockType;
    if (!validTypes.has(type)) continue;

    const defaults = createDefaultBlock(type);
    const id =
      typeof rec.id === "string" && rec.id.trim() ? rec.id.trim() : defaults.id;
    const visible = typeof rec.visible === "boolean" ? rec.visible : true;
    const rawData =
      rec.data && typeof rec.data === "object"
        ? (rec.data as Record<string, unknown>)
        : {};

    if (type === "faq") {
      const def = defaults.data as FaqBlockData;
      const items = Array.isArray(rawData.items)
        ? rawData.items
            .map((f) => {
              if (!f || typeof f !== "object") return null;
              const obj = f as Record<string, unknown>;
              return {
                q: String(obj.q ?? ""),
                a: String(obj.a ?? ""),
              };
            })
            .filter((x): x is { q: string; a: string } => x !== null)
        : def.items;
      out.push({
        id,
        type: "faq",
        visible,
        data: {
          eyebrow: String(rawData.eyebrow ?? def.eyebrow),
          heading: String(rawData.heading ?? def.heading),
          description: String(rawData.description ?? def.description),
          items,
        },
      });
      continue;
    }

    if (
      type === "treatments" ||
      type === "doctors" ||
      type === "branches" ||
      type === "results" ||
      type === "testimonials"
    ) {
      const def = defaults.data as CollectionBlockData;
      const rawLimit = Number(rawData.limit);
      out.push({
        id,
        type,
        visible,
        data: {
          eyebrow: String(rawData.eyebrow ?? def.eyebrow),
          heading: String(rawData.heading ?? def.heading),
          description: String(rawData.description ?? def.description),
          limit: Number.isFinite(rawLimit) && rawLimit >= 0 ? Math.round(rawLimit) : def.limit,
        },
      });
      continue;
    }

    out.push({
      id,
      type,
      visible,
      data: {
        ...defaults.data,
        ...rawData,
      } as never,
    });
  }

  return out;
}
