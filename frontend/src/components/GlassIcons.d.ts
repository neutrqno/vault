import type { CSSProperties, MouseEventHandler, ReactNode } from "react";

export type GlassIconColorPreset =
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

export interface GlassIconsItem {
  icon: ReactNode;
  color?: GlassIconColorPreset | string;
  label?: string;
  href?: string;
  target?: string;
  onClick?: MouseEventHandler<HTMLButtonElement | HTMLAnchorElement>;
  id?: string;
  className?: string;
}

export interface GlassIconsProps {
  items?: GlassIconsItem[];
  size?: number;
  gap?: number;
  columns?: number;
  roundness?: number;
  refraction?: number;
  bevel?: number;
  dispersion?: number;
  frost?: number;
  shine?: number;
  tint?: string;
  tintOpacity?: number;
  iconColor?: string;
  plate?: "tilt" | "offset" | "circle" | "none";
  tilt?: number;
  spread?: number;
  hover?: "lift" | "float" | "press" | "none";
  parallax?: number;
  labels?: "hover" | "always" | "none";
  intro?: boolean;
  theme?: "dark" | "light";
  className?: string;
  style?: CSSProperties;
}

declare function GlassIcons(props: GlassIconsProps): JSX.Element;
export default GlassIcons;
