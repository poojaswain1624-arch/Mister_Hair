import { NextResponse } from "next/server";
import { buildLlmsTxtContent } from "@/lib/llms";

export const revalidate = 300;

export async function GET() {
  const { markdown, robotsAllowIndex } = await buildLlmsTxtContent();

  const headers: Record<string, string> = {
    "Content-Type": "text/plain; charset=utf-8",
    "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
  };
  if (!robotsAllowIndex) {
    headers["X-Robots-Tag"] = "noindex";
  }

  return new NextResponse(markdown, {
    status: 200,
    headers,
  });
}
