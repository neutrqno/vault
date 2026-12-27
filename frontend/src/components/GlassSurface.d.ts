import type { CSSProperties, HTMLAttributes, ReactNode, RefObject } from "react";

export interface GlassGroupProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  backdrop?: RefObject<HTMLElement | null>;
  merge?: number;
  refraction?: number;
  depth?: number;
  zoom?: number;
  dispersion?: number;
  frost?: number;
  saturation?: number;
  brightness?: number;
  shine?: number;
  lightAngle?: number;
  shadow?: number;
  followPointer?: boolean;
  showFps?: boolean;
  className?: string;
}

export interface GlassSurfaceProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  shape?: string;
  backdrop?: RefObject<HTMLElement | null>;
  refraction?: number;
  depth?: number;
  zoom?: number;
  dispersion?: number;
  frost?: number;
  tint?: string;
  tintOpacity?: number;
  cutout?: boolean;
  bare?: boolean;
  saturation?: number;
  brightness?: number;
  shine?: number;
  lightAngle?: number;
  shadow?: number;
  elasticity?: number;
  interactive?: boolean;
  followPointer?: boolean;
  adaptive?: boolean;
  intro?: boolean;
  introDelay?: number;
  showFps?: boolean;
  className?: string;
  style?: CSSProperties;
}

export interface GlassLensProps {
  children?: ReactNode;
  control?: "tabs" | "segments" | "slider" | "switch";
  value?: number;
  width?: number;
  height?: number;
  inset?: number;
  tint?: string;
  vibrant?: boolean;
  onChange?: (value: number) => void;
}

export function GlassGroup(props: GlassGroupProps): JSX.Element;
export function GlassLens(props: GlassLensProps): JSX.Element;
declare const GlassSurface: React.ForwardRefExoticComponent<
  GlassSurfaceProps & React.RefAttributes<HTMLDivElement>
>;
export default GlassSurface;
