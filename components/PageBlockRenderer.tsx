import React from "react";
import {
  getPublishedBranches,
  getPublishedDoctors,
  getPublishedResults,
  getPublishedTreatments,
} from "@/lib/clinic-service";
import { getPublishedTestimonials } from "@/lib/engagement-service";
import type { PageBlock } from "@/lib/page-blocks";
import {
  PageBlockRendererView,
  type PageRenderContext,
} from "@/components/PageBlockRendererView";

export async function PageBlockRenderer({
  blocks,
}: {
  blocks: PageBlock[];
}) {
  const visibleTypes = new Set(
    blocks.filter((b) => b.visible).map((b) => b.type)
  );

  const [treatments, doctors, branches, results, testimonials] =
    await Promise.all([
      visibleTypes.has("treatments")
        ? getPublishedTreatments()
        : Promise.resolve([]),
      visibleTypes.has("doctors") ? getPublishedDoctors() : Promise.resolve([]),
      visibleTypes.has("branches")
        ? getPublishedBranches()
        : Promise.resolve([]),
      visibleTypes.has("results") ? getPublishedResults() : Promise.resolve([]),
      visibleTypes.has("testimonials")
        ? getPublishedTestimonials()
        : Promise.resolve([]),
    ]);

  const context: PageRenderContext = {
    treatments,
    doctors,
    branches,
    results,
    testimonials,
  };

  return <PageBlockRendererView blocks={blocks} context={context} />;
}
