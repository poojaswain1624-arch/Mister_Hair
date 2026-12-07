"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { useMotionEnvironment } from "@/components/SmoothScrollProvider";

interface MagneticBaseProps {
  children: React.ReactNode;
  className?: string;
  ariaLabel?: string;
}

type MagneticButtonProps =
  | (MagneticBaseProps & {
      href: string;
      onClick?: never;
      type?: never;
      disabled?: never;
    })
  | (MagneticBaseProps & {
      href?: never;
      onClick?: () => void;
      type?: "button" | "submit" | "reset";
      disabled?: boolean;
    });

export function MagneticButton(props: MagneticButtonProps) {
  const ref = useRef<HTMLElement | null>(null);
  const { prefersReducedMotion, isDesktop } = useMotionEnvironment();

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion || !isDesktop || !ref.current) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const rect = ref.current.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width - 0.5;
    const relY = (e.clientY - rect.top) / rect.height - 0.5;

    const maxShift = 8;
    const tx = Math.max(-maxShift, Math.min(maxShift, relX * 16));
    const ty = Math.max(-maxShift, Math.min(maxShift, relY * 16));
    ref.current.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0)`;
  };

  const handleMouseLeave = () => {
    if (!ref.current) return;
    ref.current.style.transform = "translate3d(0, 0, 0)";
  };

  const hasDisplayOverride = /\b(hidden|flex|inline-flex|block)\b/.test(
    props.className ?? ""
  );
  const baseClass =
    `${hasDisplayOverride ? "" : "inline-flex "}items-center justify-center gap-2.5 rounded-full transition-[colors,transform] duration-300 ease-out will-change-transform ` +
    (props.className ?? "");

  if ("href" in props && props.href) {
    return (
      <Link
        href={props.href}
        ref={ref as React.RefObject<HTMLAnchorElement>}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        aria-label={props.ariaLabel}
        className={baseClass}
      >
        {props.children}
      </Link>
    );
  }

  return (
    <button
      type={props.type ?? "button"}
      disabled={props.disabled}
      onClick={props.onClick}
      ref={ref as React.RefObject<HTMLButtonElement>}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label={props.ariaLabel}
      className={baseClass}
    >
      {props.children}
    </button>
  );
}
