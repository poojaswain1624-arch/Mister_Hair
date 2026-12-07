import { siteData } from "@/data/site";

export function MobileWhatsAppFab() {
  return (
    <a
      href={siteData.contact.whatsappHref}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Message Mister Hair on WhatsApp"
      className="fixed bottom-5 right-5 z-40 inline-flex h-13 items-center gap-2 rounded-full border border-[#E7B58C]/40 bg-[#1B1612] px-4 text-sm font-medium text-[#FBF8F3] shadow-xl transition-transform active:scale-95 md:hidden"
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="text-[#E7B58C]"
      >
        <path
          d="M20 11.5a8.5 8.5 0 0 1-12.56 7.47L3 20l1.13-4.27A8.5 8.5 0 1 1 20 11.5Z"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
      <span>WhatsApp</span>
    </a>
  );
}
