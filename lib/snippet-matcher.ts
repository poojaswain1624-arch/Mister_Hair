export type SnippetTypeValue = "HTML" | "JS" | "CSS";
export type SnippetLocationValue = "HEADER" | "BODY_OPEN" | "FOOTER";
export type SnippetDisplayScopeValue =
  | "ALL_PAGES"
  | "HOME"
  | "TREATMENTS"
  | "BLOG_POSTS"
  | "SPECIFIC_PATHS";
export type SnippetDeviceValue = "ALL" | "DESKTOP" | "MOBILE";

export interface PublicCodeSnippet {
  id: string;
  name: string;
  snippetType: SnippetTypeValue;
  location: SnippetLocationValue;
  displayScope: SnippetDisplayScopeValue;
  includePaths: string[];
  excludePaths: string[];
  deviceType: SnippetDeviceValue;
  code: string;
  priority: number;
}

export function normalizePathname(raw: string): string {
  const trimmed = raw.trim().split("?")[0]?.split("#")[0] || "/";
  const prefixed = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  if (prefixed.length > 1 && prefixed.endsWith("/")) {
    return prefixed.slice(0, -1);
  }
  return prefixed;
}

export function parsePathLines(raw: string): string[] {
  return raw
    .split(/[\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const clean = item.split("?")[0]?.split("#")[0] || "/";
      const prefixed = clean.startsWith("/") ? clean : `/${clean}`;
      if (prefixed.length > 2 && prefixed.endsWith("/") && !prefixed.endsWith("/*")) {
        return prefixed.slice(0, -1);
      }
      return prefixed;
    });
}

export function matchesPathPattern(pathname: string, pattern: string): boolean {
  const normalizedPath = normalizePathname(pathname);
  const cleanPattern = pattern.trim();
  if (!cleanPattern) return false;

  if (cleanPattern === "*" || cleanPattern === "/*") {
    return true;
  }

  if (cleanPattern.endsWith("/*")) {
    const prefix = cleanPattern.slice(0, -2) || "/";
    const normalizedPrefix = normalizePathname(prefix);
    return (
      normalizedPath === normalizedPrefix ||
      normalizedPath.startsWith(`${normalizedPrefix}/`)
    );
  }

  return normalizedPath === normalizePathname(cleanPattern);
}

export function matchesSnippetPath(
  snippet: Pick<
    PublicCodeSnippet,
    "displayScope" | "includePaths" | "excludePaths"
  >,
  rawPathname: string
): boolean {
  const pathname = normalizePathname(rawPathname);

  // Security & lockout safety: custom code never executes inside /admin or /api
  if (
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/api" ||
    pathname.startsWith("/api/")
  ) {
    return false;
  }

  if (
    snippet.excludePaths.some((pattern) =>
      matchesPathPattern(pathname, pattern)
    )
  ) {
    return false;
  }

  switch (snippet.displayScope) {
    case "ALL_PAGES":
      return true;
    case "HOME":
      return pathname === "/";
    case "TREATMENTS":
      return pathname === "/treatments" || pathname.startsWith("/treatments/");
    case "BLOG_POSTS":
      return pathname === "/blog" || pathname.startsWith("/blog/");
    case "SPECIFIC_PATHS":
      return snippet.includePaths.some((pattern) =>
        matchesPathPattern(pathname, pattern)
      );
    default:
      return false;
  }
}

export function matchesSnippetDevice(
  deviceType: SnippetDeviceValue,
  viewportWidth: number
): boolean {
  if (deviceType === "ALL") return true;
  if (deviceType === "DESKTOP") return viewportWidth >= 768;
  return viewportWidth < 768;
}

export function buildExecutableHtml(snippet: {
  snippetType: SnippetTypeValue;
  code: string;
}): string {
  const raw = snippet.code.trim();
  if (!raw) return "";

  if (snippet.snippetType === "CSS") {
    if (/^<style\b/i.test(raw)) return raw;
    return `<style>${raw}</style>`;
  }

  if (snippet.snippetType === "JS") {
    if (/^<script\b/i.test(raw)) return raw;
    return `<script>${raw}</script>`;
  }

  return raw;
}
