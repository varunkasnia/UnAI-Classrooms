"use client";

import {
  Bot,
  CircuitBoard,
  Cpu,
  Gauge,
  Radio,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export type ModuleKey =
  | "rover"
  | "arm"
  | "circuit"
  | "sensor"
  | "sim"
  | "controller";

export const MODULE_BADGES: Record<
  ModuleKey,
  { label: string; bg: string; fg: string; border?: string }
> = {
  rover: {
    label: "Rovers",
    bg: "#f3f4f6",
    fg: "#111827",
    border: "1px solid #e5e7eb",
  },
  arm: {
    label: "Arms",
    bg: "#111113",
    fg: "#ffffff",
  },
  circuit: {
    label: "Circuits",
    bg: "#d97757",
    fg: "#ffffff",
  },
  sensor: {
    label: "Sensors",
    bg: "#5b73ff",
    fg: "#ffffff",
  },
  sim: {
    label: "3D Labs",
    bg: "#1f7a8c",
    fg: "#ffffff",
  },
  controller: {
    label: "Control",
    bg: "#171717",
    fg: "#60a5fa",
  },
};

export function ModuleIconTile({
  kind,
  size = "md",
  className = "",
}: {
  kind: ModuleKey;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}) {
  const cfg = MODULE_BADGES[kind];
  const dims =
    size === "xs"
      ? { box: 20, icon: 11, r: 6 }
      : size === "sm"
        ? { box: 26, icon: 14, r: 7 }
        : size === "lg"
          ? { box: 52, icon: 25, r: 15 }
          : { box: 34, icon: 17, r: 10 };

  const Icon =
    kind === "rover"
      ? Bot
      : kind === "arm"
        ? Cpu
        : kind === "circuit"
          ? CircuitBoard
          : kind === "sensor"
            ? Radio
            : kind === "sim"
              ? Sparkles
              : Gauge;

  return (
    <span
      className={`av-tile ${className}`}
      style={{
        width: dims.box,
        height: dims.box,
        borderRadius: dims.r,
        background: cfg.bg,
        color: cfg.fg,
        border: cfg.border ?? "1px solid rgba(0,0,0,0.06)",
      }}
      aria-hidden="true"
    >
      <Icon size={dims.icon} strokeWidth={2.1} />
    </span>
  );
}

/** Compact BOSOQ robot-eyes mark (matches the first 'O' of bosoq-logo.svg) for dark icon tiles & isometric center */
export function BosoqEyesMark({
  size = 24,
  color = "currentColor",
}: {
  size?: number;
  color?: string;
}) {
  return (
    <svg
      width={size}
      height={Math.round(size * 0.78)}
      viewBox="0 0 88 70"
      fill="none"
      aria-hidden="true"
    >
      <rect
        x="6"
        y="6"
        width="76"
        height="58"
        rx="29"
        stroke={color}
        strokeWidth="9.5"
      />
      <rect x="31.5" y="25" width="8.5" height="20" rx="4.25" fill={color} />
      <rect x="48" y="25" width="8.5" height="20" rx="4.25" fill={color} />
    </svg>
  );
}

export function GlossPillButton({
  href,
  children,
  className = "",
  size = "md",
}: {
  href: string;
  children: ReactNode;
  className?: string;
  size?: "sm" | "md";
}) {
  return (
    <Link
      href={href}
      className={`av-gloss-btn ${size === "sm" ? "av-gloss-sm" : ""} ${className}`}
    >
      <span className="av-gloss-inner">{children}</span>
    </Link>
  );
}

