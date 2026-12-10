"use client";

// 시험용: 움직이는 Liquid Glass 카드. Liquid Glass의 GlassCard와 같은 유리(CARD_OPTICS)지만
// GlassLayer의 swell·pulse를 켤 수 있다. 마우스를 올리면 출렁이며 부풀고, 누르면 커지며,
// pulse 값이 바뀔 때 한 번 출렁인다. 원본(src/components/liquid-glass/glass-card.tsx)은 그대로 둔다.
// 되돌리려면 BlockList.tsx의 LIQUID_BLOCK_CARDS를 false로.

import { useMemo, type CSSProperties, type HTMLAttributes, type ReactNode } from "react";
import { GlassLayer, type GlassOptics } from "@/components/liquid-glass";

export type LiquidCardProps = {
  children?: ReactNode;
  tint?: number;
  blur?: number;
  /** 마우스를 올리면 부풀고 누르면 커진다. false면 GlassCard처럼 가만히 있다. */
  swell?: boolean;
  /** 값이 바뀌면 한 번 출렁인다. */
  pulse?: unknown;
  className?: string;
} & Omit<HTMLAttributes<HTMLDivElement>, "children" | "className">;

// GlassCard의 CARD_OPTICS와 같은 값. 그림자는 버튼과 같은 세기(0.35)로 약하게.
const OPTICS: GlassOptics = {
  bendMode: "radial",
  borderColor: "#000000",
  borderAlpha: 0,
  borderWidth: 0.95,
  outlineColor: "#000000",
  outlineAlpha: 0,
  outlineWidth: 0.1,
  frostMix: 1,
  frostEdge: 1,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
};
const SHADOW = "0 6px 16px rgba(0, 0, 0, 0.05), 0 12px 28px rgba(0, 0, 0, 0.05)";
const DARK = { tintColor: "#282828", tint: 0.62, borderColor: "#ffffff", borderAlpha: 0.45, outlineColor: "#000000", outlineAlpha: 0.17 };

export function LiquidCard({ children, tint = 0.55, blur = 3, swell = true, pulse, className = "", style, ...rest }: LiquidCardProps) {
  const look = {
    "--glass-card-tint": `${Math.min(1, Math.max(0, tint)) * 100}%`,
    "--glass-card-blur": `${Math.max(0, blur)}px`,
  } as CSSProperties;
  const optics = useMemo<GlassOptics>(() => ({ ...OPTICS, dark: { ...DARK, tint } }), [tint]);
  return (
    <div
      data-glass-host=""
      className={`relative border border-transparent bg-white/(--glass-card-tint) text-neutral-900 backdrop-blur-(--glass-card-blur) backdrop-saturate-150 ${className}`}
      style={{ ...look, ...style }}
      {...rest}
    >
      {/* GlassLayer는 host의 첫 자식이어야 한다. pull은 끈다(블록 끌어 옮기기와 겹치지 않게). */}
      <GlassLayer material="clear" tint={tint} blur={blur} swell={swell} pull={false} pulse={pulse} pulseHold={0.12} optics={optics} />
      <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit]" style={{ zIndex: -2, boxShadow: SHADOW }} />
      {children}
    </div>
  );
}
