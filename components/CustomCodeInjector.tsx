"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  buildExecutableHtml,
  matchesSnippetDevice,
  matchesSnippetPath,
  type PublicCodeSnippet,
  type SnippetLocationValue,
} from "@/lib/snippet-matcher";

function createExecutableNodes(
  html: string,
  snippetId: string
): Node[] {
  if (!html.trim()) return [];
  const range = document.createRange();
  const fragment = range.createContextualFragment(html);
  const created: Node[] = [];

  const convertNode = (node: Node): Node => {
    if (node instanceof HTMLScriptElement) {
      const script = document.createElement("script");
      for (const attr of Array.from(node.attributes)) {
        script.setAttribute(attr.name, attr.value);
      }
      if (!script.hasAttribute("data-mh-snippet")) {
        script.setAttribute("data-mh-snippet", snippetId);
      }
      if (node.textContent) {
        script.textContent = node.textContent;
      }
      return script;
    }

    if (node instanceof Element) {
      node.setAttribute("data-mh-snippet", snippetId);
      const nestedScripts = Array.from(node.querySelectorAll("script"));
      for (const oldScript of nestedScripts) {
        const freshScript = document.createElement("script");
        for (const attr of Array.from(oldScript.attributes)) {
          freshScript.setAttribute(attr.name, attr.value);
        }
        if (oldScript.textContent) {
          freshScript.textContent = oldScript.textContent;
        }
        oldScript.parentNode?.replaceChild(freshScript, oldScript);
      }
    }

    return node;
  };

  for (const child of Array.from(fragment.childNodes)) {
    created.push(convertNode(child));
  }

  return created;
}

export function CustomCodeInjector({
  snippets,
  location,
}: {
  snippets: PublicCodeSnippet[];
  location: SnippetLocationValue;
}) {
  const pathname = usePathname() || "/";
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState<number>(1280);

  useEffect(() => {
    const syncWidth = () => setViewportWidth(window.innerWidth);
    syncWidth();
    window.addEventListener("resize", syncWidth);
    return () => window.removeEventListener("resize", syncWidth);
  }, []);

  useEffect(() => {
    const matching = snippets.filter(
      (s) =>
        s.location === location &&
        matchesSnippetPath(s, pathname) &&
        matchesSnippetDevice(s.deviceType, viewportWidth)
    );

    const mountTarget =
      location === "HEADER" ? document.head : containerRef.current;
    if (!mountTarget) return;

    const insertedNodes: Node[] = [];

    for (const snippet of matching) {
      const html = buildExecutableHtml(snippet);
      const nodes = createExecutableNodes(html, snippet.id);
      for (const node of nodes) {
        mountTarget.appendChild(node);
        insertedNodes.push(node);
      }
    }

    return () => {
      for (const node of insertedNodes) {
        if (node.parentNode) {
          node.parentNode.removeChild(node);
        }
      }
    };
  }, [snippets, location, pathname, viewportWidth]);

  if (location === "HEADER") {
    return null;
  }

  return (
    <div
      ref={containerRef}
      data-custom-code-slot={location.toLowerCase()}
      className="contents"
    />
  );
}
