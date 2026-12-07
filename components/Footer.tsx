import Link from "next/link";
import { siteData } from "@/data/site";

export function Footer() {
  const companyLinks = [
    { label: "About Mister Hair", href: "/#about" },
    { label: "Surgical Team", href: "/doctors" },
    { label: "Our Clinics", href: "/clinics" },
    { label: "Patient Results", href: "/results" },
    { label: "Pricing Guide", href: "/pricing" },
    { label: "Clinical Journal", href: "/blog" },
    { label: "Book Consultation", href: "/contact" },
    { label: "Privacy Policy", href: "/privacy-policy" },
  ];

  return (
    <footer className="border-t border-[#1B1612]/10 bg-[#F3EBDF] text-[#1B1612]">
      <div className="mx-auto max-w-7xl px-6 py-16 sm:px-8 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <Link
              href="/"
              className="font-display text-3xl font-medium tracking-tight"
            >
              <span>{siteData.brand.prefix}</span>{" "}
              <span className="text-[#A44E24]">{siteData.brand.accent}</span>
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#1B1612]/75">
              {siteData.brand.tagline}
            </p>
            <div className="mt-6 space-y-2 text-sm">
              <p className="font-medium text-[#1B1612]">Headquarters</p>
              <p className="text-[#1B1612]/75">
                {siteData.contact.headquartersAddress}
              </p>
              <p className="pt-2">
                <a
                  href={siteData.contact.phoneHref}
                  className="font-semibold text-[#A44E24] hover:underline"
                >
                  {siteData.contact.phoneDisplay}
                </a>
              </p>
              <p>
                <a
                  href={`mailto:${siteData.contact.email}`}
                  className="text-[#1B1612]/80 hover:text-[#A44E24]"
                >
                  {siteData.contact.email}
                </a>
              </p>
              <p>
                <a
                  href={siteData.contact.whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-[#A44E24] hover:underline"
                >
                  WhatsApp: {siteData.contact.whatsappDisplay}
                </a>
              </p>
              <div className="flex items-center gap-4 pt-2 text-xs font-medium text-[#1B1612]/75">
                <a
                  href="https://www.instagram.com/misterhair_clinic/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#A44E24]"
                >
                  Instagram ↗
                </a>
                <a
                  href="https://www.youtube.com/@misterhairclinic"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#A44E24]"
                >
                  YouTube ↗
                </a>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A44E24]">
              Treatments
            </h2>
            <ul className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-1">
              {siteData.treatments.map((t) => (
                <li key={t.slug}>
                  <Link
                    href={`/treatments/${t.slug}`}
                    className="text-sm text-[#1B1612]/80 transition-colors hover:text-[#A44E24]"
                  >
                    {t.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#A44E24]">
              Clinic &amp; Company
            </h2>
            <ul className="mt-5 grid grid-cols-2 gap-2.5">
              {companyLinks.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="text-sm text-[#1B1612]/80 transition-colors hover:text-[#A44E24]"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-8 rounded-[20px] border border-[#1B1612]/10 bg-[#FBF8F3] p-5">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#A44E24]">
                Clinical Hours
              </p>
              <p className="mt-1.5 text-sm text-[#1B1612]">
                {siteData.contact.hoursSummary}
              </p>
              <Link
                href="/contact"
                className="mt-3 inline-flex text-xs font-semibold uppercase tracking-[0.14em] text-[#1B1612] underline underline-offset-4 hover:text-[#A44E24]"
              >
                Schedule trichoscopy scan →
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-14 border-t border-[#1B1612]/10 pt-8 text-xs leading-relaxed text-[#1B1612]/70">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <p className="font-medium text-[#1B1612]">
              {siteData.brand.complianceLine}
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href="/privacy-policy" className="hover:text-[#A44E24]">
                Privacy Policy
              </Link>
              <span>© {new Date().getFullYear()} {siteData.brand.name}</span>
            </div>
          </div>
          <p className="mt-2 text-[#1B1612]/60">
            {siteData.brand.clinicalDisclaimer}
          </p>
        </div>
      </div>
    </footer>
  );
}
