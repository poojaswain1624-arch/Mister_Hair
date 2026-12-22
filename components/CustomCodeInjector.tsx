"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import {
  buildExecutableHtml,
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
  const [deviceBucket, setDeviceBucket] = useState<"desktop" | "mobile" | null>(
    null
  );

  useEffect(() => {
    const syncDevice = () => {
      const next = window.innerWidth < 768 ? "mobile" : "desktop";
      setDeviceBucket((prev) => (prev === next ? prev : next));
    };
    syncDevice();
    window.addEventListener("resize", syncDevice);
    return () => window.removeEventListener("resize", syncDevice);
  }, []);

  useEffect(() => {
    if (!deviceBucket) return;

    const matching = snippets.filter((s) => {
      if (s.location !== location) return false;
      if (!matchesSnippetPath(s, pathname)) return false;
      if (s.deviceType === "DESKTOP" && deviceBucket !== "desktop") return false;
      if (s.deviceType === "MOBILE" && deviceBucket !== "mobile") return false;
      return true;
    });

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
  }, [snippets, location, pathname, deviceBucket]);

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
