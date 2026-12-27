import type { ReactNode } from "react";

export type GlassTone =
  | "blue"
  | "purple"
  | "red"
  | "indigo"
  | "orange"
  | "green"
  | "teal"
  | "pink"
  | "graphite"
  | "silver";

const GLASS_GRADIENTS: Record<GlassTone, string> = {
  blue: "linear-gradient(135deg, hsl(214, 95%, 66%), hsl(226, 80%, 50%))",
  purple: "linear-gradient(135deg, hsl(276, 84%, 70%), hsl(262, 66%, 52%))",
  red: "linear-gradient(135deg, hsl(354, 95%, 68%), hsl(342, 80%, 52%))",
  indigo: "linear-gradient(135deg, hsl(236, 90%, 72%), hsl(246, 64%, 54%))",
  orange: "linear-gradient(135deg, hsl(38, 100%, 62%), hsl(20, 94%, 54%))",
  green: "linear-gradient(135deg, hsl(146, 66%, 54%), hsl(162, 82%, 34%))",
  teal: "linear-gradient(135deg, hsl(184, 80%, 56%), hsl(196, 84%, 40%))",
  pink: "linear-gradient(135deg, hsl(326, 92%, 74%), hsl(314, 70%, 54%))",
  graphite: "linear-gradient(135deg, hsl(250, 6%, 46%), hsl(250, 8%, 22%))",
  silver: "linear-gradient(135deg, hsl(240, 6%, 92%), hsl(240, 5%, 70%))",
};

const SIZE_CLASSES = {
  xs: "w-7 h-7",
  sm: "w-9 h-9",
  md: "w-11 h-11",
  lg: "w-12 h-12",
} as const;

interface GlassTileProps {
  tone?: GlassTone;
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
  children: ReactNode;
}

/**
 * Tilted gradient plate behind frosted beveled glass square matching the
 * React Bits GlassIcons visual grammar for inline UI cards, headers, and states.
 */
export function GlassTile({
  tone = "blue",
  size = "md",
  className = "",
  children,
}: GlassTileProps) {
  return (
    <span className={`vault-glass-tile ${SIZE_CLASSES[size]} ${className}`} aria-hidden="true">
      <span
        className="vault-glass-tile-plate"
        style={{ background: GLASS_GRADIENTS[tone] }}
      />
      <span className="vault-glass-tile-front">
        <span className="drop-shadow-[0_1px_3px_rgba(0,0,0,0.3)] flex items-center justify-center">
          {children}
        </span>
      </span>
    </span>
  );
}
