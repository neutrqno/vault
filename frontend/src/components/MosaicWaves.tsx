"use client";

import React, { useEffect, useRef, useState } from "react";

export interface MosaicWavesProps {
  width?: string | number;
  height?: string | number;
  className?: string;
  children?: React.ReactNode;
  pitch?: number;
  fill?: number;
  shape?: "square" | "dot" | "diamond" | "weave" | "lines" | "halftone";
  feather?: number;
  speed?: number;
  warp?: number;
  warpScale?: number;
  detailScale?: number;
  waveScale?: number;
  falloff?: number;
  brightness?: number;
  ambient?: number;
  color?: string;
  hotColor?: string;
  backgroundColor?: string;
  gamma?: number;
  vignette?: number;
  opacity?: number;
  cursorInteraction?: boolean;
  cursorPull?: number;
  cursorGlow?: number;
  cursorReach?: number;
  adaptiveQuality?: boolean;
  targetFps?: number;
  dpr?: number;
  paused?: boolean;
  theme?: "auto" | "light" | "dark";
  colorSpace?: "linear" | "srgb";
  relief?: number;
}

const VERTEX_SHADER = `
  attribute vec2 a_position;
  void main() {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision highp float;

  uniform vec2 u_resolution;
  uniform float u_dpr;
  uniform float u_time;

  uniform float u_pitch;
  uniform float u_fill;
  uniform float u_feather;
  uniform int u_shape;

  uniform float u_warp;
  uniform float u_warpScale;
  uniform float u_detailScale;
  uniform float u_waveScale;
  uniform float u_falloff;
  uniform float u_brightness;
  uniform float u_ambient;
  uniform float u_relief;
  uniform float u_gamma;
  uniform float u_vignette;
  uniform float u_opacity;

  uniform vec3 u_color;
  uniform vec3 u_hotColor;
  uniform vec3 u_bgColor;
  uniform float u_bgAlpha;
  uniform int u_colorSpace;

  uniform vec2 u_mouse;
  uniform float u_mouseActive;
  uniform float u_cursorInteraction;
  uniform float u_cursorPull;
  uniform float u_cursorGlow;
  uniform float u_cursorReach;

  // Smooth value noise & FBM
  float hash(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = rot * p * 2.02;
      a *= 0.5;
    }
    return v;
  }

  vec3 toLinear(vec3 c) {
    return pow(max(c, vec3(0.0)), vec3(2.2));
  }

  vec3 toSRGB(vec3 c) {
    return pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));
  }

  float sampleWaveField(vec2 uv, float t) {
    // Primary domain warp
    vec2 q = vec2(
      fbm(uv * u_warpScale + vec2(t * 0.25, t * 0.14)),
      fbm(uv * u_warpScale + vec2(5.2, 1.3) - vec2(t * 0.18, t * 0.21))
    );

    // Finer detail warp riding inside the first
    vec2 r = vec2(
      fbm(uv * u_detailScale + q * 2.2 + vec2(1.7, 9.2) + t * 0.15),
      fbm(uv * u_detailScale + q * 2.2 + vec2(8.3, 2.8) - t * 0.12)
    );

    vec2 warped = uv + (q - 0.5) * u_warp * 1.45 + (r - 0.5) * u_warp * 0.55;

    // Rolling wave field
    float w1 = sin(warped.x * u_waveScale * 1.55 + warped.y * u_waveScale * 0.85 + t * 0.7);
    float w2 = cos(warped.y * u_waveScale * 1.35 - warped.x * u_waveScale * 0.95 - t * 0.55);
    float wave = 0.5 + 0.25 * (w1 + w2);

    // Combine with organic FBM cresting
    float ridge = 1.0 - abs(fbm(warped * u_waveScale * 0.5 + t * 0.08) * 2.0 - 1.0);
    float field = mix(wave, ridge, 0.55);

    // Tight bright ridges via falloff exponent
    return pow(clamp(field, 0.0, 1.0), max(u_falloff, 0.1)) * u_brightness;
  }

  float tileMask(vec2 local, float fillSize, float feather) {
    // local is centered in [-0.5, 0.5]
    float halfFill = clamp(fillSize, 0.01, 1.0) * 0.5;
    float f = max(feather * 0.5, 0.005);

    if (u_shape == 1) {
      // dot
      float d = length(local);
      return 1.0 - smoothstep(halfFill - f, halfFill + f, d);
    } else if (u_shape == 2) {
      // diamond
      float d = abs(local.x) + abs(local.y);
      return 1.0 - smoothstep(halfFill - f, halfFill + f, d);
    } else if (u_shape == 3) {
      // lines
      float d = abs(local.y);
      return 1.0 - smoothstep(halfFill - f, halfFill + f, d);
    } else if (u_shape == 4) {
      // weave
      float d = min(abs(local.x), abs(local.y));
      return 1.0 - smoothstep(halfFill * 0.5 - f, halfFill * 0.5 + f, d);
    } else if (u_shape == 5) {
      // halftone
      float d = length(local);
      return 1.0 - smoothstep(halfFill - f, halfFill + f, d);
    } else {
      // square (default)
      vec2 d = abs(local);
      float box = max(d.x, d.y);
      return 1.0 - smoothstep(halfFill - f, halfFill + f, box);
    }
  }

  void main() {
    vec2 cssPx = gl_FragCoord.xy / max(u_dpr, 0.001);
    vec2 resCss = u_resolution / max(u_dpr, 0.001);

    float pitch = max(u_pitch, 1.0);
    vec2 cellIndex = floor(cssPx / pitch);
    vec2 cellCenterPx = (cellIndex + 0.5) * pitch;
    vec2 local = fract(cssPx / pitch) - 0.5;

    // Aspect-corrected UVs sampled per tile center so each tile is uniformly lit
    vec2 uv = (cellCenterPx - 0.5 * resCss) / max(resCss.y, 1.0);
    vec2 fragUv = (cssPx - 0.5 * resCss) / max(resCss.y, 1.0);

    // Cursor pull & glow
    float cursorGlowBoost = 0.0;
    if (u_cursorInteraction > 0.5 && u_mouseActive > 0.001) {
      vec2 mouseUv = (u_mouse - 0.5 * resCss) / max(resCss.y, 1.0);
      vec2 delta = uv - mouseUv;
      float dist = length(delta);
      float reach = max(u_cursorReach, 0.02);
      float influence = exp(-(dist * dist) / (reach * reach * 0.5)) * u_mouseActive;
      uv -= delta * influence * u_cursorPull * 0.35;
      cursorGlowBoost = influence * u_cursorGlow * 2.5;
    }

    float t = u_time;
    float h = sampleWaveField(uv, t);

    // Subtle directional relief along wave folds
    float eps = 0.015;
    float hx = sampleWaveField(uv + vec2(eps, 0.0), t);
    float hy = sampleWaveField(uv + vec2(0.0, eps), t);
    float slope = (hx - h) + (hy - h);
    float reliefMod = 1.0 + clamp(slope * u_relief * 4.0, -0.45, 0.65);

    float energy = clamp(u_ambient + h * reliefMod + cursorGlowBoost, 0.0, 2.0);
    energy = pow(max(energy, 0.0), 1.0 / max(u_gamma, 0.1));
    energy = clamp(energy, 0.0, 1.0);

    // Color interpolation from base color to hot crest color
    vec3 baseC = u_colorSpace == 0 ? toLinear(u_color) : u_color;
    vec3 hotC = u_colorSpace == 0 ? toLinear(u_hotColor) : u_hotColor;
    vec3 bgC = u_colorSpace == 0 ? toLinear(u_bgColor) : u_bgColor;

    float crestMix = smoothstep(0.45, 1.0, energy);
    vec3 tileColor = mix(baseC, hotC, crestMix * 0.85);

    // For halftone, scale tile size with energy
    float dynamicFill = u_shape == 5 ? u_fill * (0.25 + 0.75 * energy) : u_fill;
    float mask = tileMask(local, dynamicFill, u_feather);

    // Blend tile over background
    float tileAlpha = mask * energy;
    vec3 col = mix(bgC, tileColor, tileAlpha);

    // Vignette
    if (u_vignette > 0.001) {
      float vDist = length(fragUv * vec2(resCss.y / max(resCss.x, 1.0), 1.0) * 1.45);
      float vig = 1.0 - smoothstep(0.45, 1.35, vDist) * u_vignette;
      col *= vig;
    }

    if (u_colorSpace == 0) {
      col = toSRGB(col);
    }

    float outAlpha = mix(u_bgAlpha, 1.0, tileAlpha) * u_opacity;
    gl_FragColor = vec4(col, outAlpha);
  }
`;

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16) / 255;
    const g = parseInt(clean[1] + clean[1], 16) / 255;
    const b = parseInt(clean[2] + clean[2], 16) / 255;
    return [r, g, b];
  }
  const full = clean.padEnd(6, "0").slice(0, 6);
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return [isNaN(r) ? 0 : r, isNaN(g) ? 0 : g, isNaN(b) ? 0 : b];
}

function shapeToInt(shape: MosaicWavesProps["shape"]): number {
  switch (shape) {
    case "dot":
      return 1;
    case "diamond":
      return 2;
    case "lines":
      return 3;
    case "weave":
      return 4;
    case "halftone":
      return 5;
    case "square":
    default:
      return 0;
  }
}

export const MosaicWaves: React.FC<MosaicWavesProps> = ({
  width = "100%",
  height = "100%",
  className = "",
  children,
  pitch = 4,
  fill = 0.56,
  shape = "square",
  feather = 0.29,
  speed = 0.38,
  warp = 0.375,
  warpScale = 3,
  detailScale = 7,
  waveScale = 4,
  falloff = 5,
  brightness = 5,
  ambient = 0,
  color = "#1a52b5",
  hotColor,
  backgroundColor = "#000000",
  gamma = 1.5,
  vignette = 0,
  opacity = 1,
  cursorInteraction = true,
  cursorPull = 0.73,
  cursorGlow = 0.25,
  cursorReach = 0.28,
  adaptiveQuality = true,
  targetFps = 60,
  dpr = 2,
  paused = false,
  theme = "dark",
  colorSpace = "linear",
  relief = 0.37,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  const mouseRef = useRef({ x: 0, y: 0, tx: 0, ty: 0, active: 0, targetActive: 0 });
  const propsRef = useRef({
    pitch,
    fill,
    shape,
    feather,
    speed,
    warp,
    warpScale,
    detailScale,
    waveScale,
    falloff,
    brightness,
    ambient,
    color,
    hotColor,
    backgroundColor,
    gamma,
    vignette,
    opacity,
    cursorInteraction,
    cursorPull,
    cursorGlow,
    cursorReach,
    adaptiveQuality,
    targetFps,
    dpr,
    paused,
    theme,
    colorSpace,
    relief,
  });

  propsRef.current = {
    pitch,
    fill,
    shape,
    feather,
    speed,
    warp,
    warpScale,
    detailScale,
    waveScale,
    falloff,
    brightness,
    ambient,
    color,
    hotColor,
    backgroundColor,
    gamma,
    vignette,
    opacity,
    cursorInteraction,
    cursorPull,
    cursorGlow,
    cursorReach,
    adaptiveQuality,
    targetFps,
    dpr,
    paused,
    theme,
    colorSpace,
    relief,
  };

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", handler);
    return () => mq.removeEventListener("change", handler);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: false });
    if (!gl) return;

    const compileShader = (type: number, source: string) => {
      const shader = gl.createShader(type);
      if (!shader) return null;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
        gl.deleteShader(shader);
        return null;
      }
      return shader;
    };

    const vs = compileShader(gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = compileShader(gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) return;

    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    const posBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, posBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    const locs = {
      resolution: gl.getUniformLocation(program, "u_resolution"),
      dpr: gl.getUniformLocation(program, "u_dpr"),
      time: gl.getUniformLocation(program, "u_time"),
      pitch: gl.getUniformLocation(program, "u_pitch"),
      fill: gl.getUniformLocation(program, "u_fill"),
      feather: gl.getUniformLocation(program, "u_feather"),
      shape: gl.getUniformLocation(program, "u_shape"),
      warp: gl.getUniformLocation(program, "u_warp"),
      warpScale: gl.getUniformLocation(program, "u_warpScale"),
      detailScale: gl.getUniformLocation(program, "u_detailScale"),
      waveScale: gl.getUniformLocation(program, "u_waveScale"),
      falloff: gl.getUniformLocation(program, "u_falloff"),
      brightness: gl.getUniformLocation(program, "u_brightness"),
      ambient: gl.getUniformLocation(program, "u_ambient"),
      relief: gl.getUniformLocation(program, "u_relief"),
      gamma: gl.getUniformLocation(program, "u_gamma"),
      vignette: gl.getUniformLocation(program, "u_vignette"),
      opacity: gl.getUniformLocation(program, "u_opacity"),
      color: gl.getUniformLocation(program, "u_color"),
      hotColor: gl.getUniformLocation(program, "u_hotColor"),
      bgColor: gl.getUniformLocation(program, "u_bgColor"),
      bgAlpha: gl.getUniformLocation(program, "u_bgAlpha"),
      colorSpace: gl.getUniformLocation(program, "u_colorSpace"),
      mouse: gl.getUniformLocation(program, "u_mouse"),
      mouseActive: gl.getUniformLocation(program, "u_mouseActive"),
      cursorInteraction: gl.getUniformLocation(program, "u_cursorInteraction"),
      cursorPull: gl.getUniformLocation(program, "u_cursorPull"),
      cursorGlow: gl.getUniformLocation(program, "u_cursorGlow"),
      cursorReach: gl.getUniformLocation(program, "u_cursorReach"),
    };

    let currentDprScale = 1;
    let widthCss = 1;
    let heightCss = 1;

    const resize = () => {
      const rect = container.getBoundingClientRect();
      widthCss = Math.max(1, Math.floor(rect.width));
      heightCss = Math.max(1, Math.floor(rect.height));
      const maxDpr = Math.min(window.devicePixelRatio || 1, propsRef.current.dpr, 2);
      const effectiveDpr = Math.max(0.75, maxDpr * currentDprScale);
      canvas.width = Math.floor(widthCss * effectiveDpr);
      canvas.height = Math.floor(heightCss * effectiveDpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      mouseRef.current.tx = e.clientX - rect.left;
      mouseRef.current.ty = rect.height - (e.clientY - rect.top);
      mouseRef.current.targetActive = 1;
    };

    const onLeave = () => {
      mouseRef.current.targetActive = 0;
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let frameTimes: number[] = [];

    const render = (now: number) => {
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      const p = propsRef.current;

      if (!p.paused && !reducedMotion) {
        elapsed += dt * p.speed;
      }

      // Adaptive DPR pass
      if (p.adaptiveQuality && !p.paused && !reducedMotion) {
        frameTimes.push(dt);
        if (frameTimes.length > 30) {
          const avg = frameTimes.reduce((a, b) => a + b, 0) / frameTimes.length;
          const targetDt = 1 / Math.max(p.targetFps, 15);
          if (avg > targetDt * 1.35 && currentDprScale > 0.6) {
            currentDprScale = Math.max(0.6, currentDprScale - 0.1);
            resize();
          } else if (avg < targetDt * 0.95 && currentDprScale < 1) {
            currentDprScale = Math.min(1, currentDprScale + 0.05);
            resize();
          }
          frameTimes = [];
        }
      }

      // Smooth cursor interpolation
      const m = mouseRef.current;
      m.x += (m.tx - m.x) * Math.min(1, dt * 10);
      m.y += (m.ty - m.y) * Math.min(1, dt * 10);
      m.active += (m.targetActive - m.active) * Math.min(1, dt * 6);

      const effectiveDpr = canvas.width / Math.max(widthCss, 1);
      const isTransparent = p.backgroundColor === "transparent";
      const [cr, cg, cb] = hexToRgb(p.color);
      const resolvedHot = p.hotColor || (p.theme === "light" ? "#5a8dee" : "#89b4fa");
      const [hr, hg, hb] = hexToRgb(resolvedHot);
      const [br, bg, bb] = isTransparent ? [0, 0, 0] : hexToRgb(p.backgroundColor);

      gl.useProgram(program);
      gl.uniform2f(locs.resolution, canvas.width, canvas.height);
      gl.uniform1f(locs.dpr, effectiveDpr);
      gl.uniform1f(locs.time, elapsed);
      gl.uniform1f(locs.pitch, p.pitch);
      gl.uniform1f(locs.fill, p.fill);
      gl.uniform1f(locs.feather, p.feather);
      gl.uniform1i(locs.shape, shapeToInt(p.shape));
      gl.uniform1f(locs.warp, p.warp);
      gl.uniform1f(locs.warpScale, p.warpScale);
      gl.uniform1f(locs.detailScale, p.detailScale);
      gl.uniform1f(locs.waveScale, p.waveScale);
      gl.uniform1f(locs.falloff, p.falloff);
      gl.uniform1f(locs.brightness, p.brightness);
      gl.uniform1f(locs.ambient, p.ambient);
      gl.uniform1f(locs.relief, p.relief);
      gl.uniform1f(locs.gamma, p.gamma);
      gl.uniform1f(locs.vignette, p.vignette);
      gl.uniform1f(locs.opacity, p.opacity);
      gl.uniform3f(locs.color, cr, cg, cb);
      gl.uniform3f(locs.hotColor, hr, hg, hb);
      gl.uniform3f(locs.bgColor, br, bg, bb);
      gl.uniform1f(locs.bgAlpha, isTransparent ? 0.0 : 1.0);
      gl.uniform1i(locs.colorSpace, p.colorSpace === "linear" ? 0 : 1);
      gl.uniform2f(locs.mouse, m.x, m.y);
      gl.uniform1f(locs.mouseActive, m.active);
      gl.uniform1f(locs.cursorInteraction, p.cursorInteraction ? 1.0 : 0.0);
      gl.uniform1f(locs.cursorPull, p.cursorPull);
      gl.uniform1f(locs.cursorGlow, p.cursorGlow);
      gl.uniform1f(locs.cursorReach, p.cursorReach);

      gl.drawArrays(gl.TRIANGLES, 0, 6);
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
    };
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden ${className}`}
      style={{
        width: typeof width === "number" ? `${width}px` : width,
        height: typeof height === "number" ? `${height}px` : height,
      }}
    >
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 h-full w-full block"
      />
      {children ? <div className="relative z-10 h-full w-full">{children}</div> : null}
    </div>
  );
};

export default MosaicWaves;
