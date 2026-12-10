"use client";

// 시험용: 프로필 카드를 움직이는 Liquid Glass로 그리는 껍데기(<article>).
// 사용자의 카드 디자인(배경색·투명도·테두리·흐림·그림자)을 유리의 틴트·테두리·흐림으로 옮긴다.
// 유리가 그려지기 전과 WebGL2가 없을 때는 style(지금까지의 CSS 카드)이 그대로 보인다.
// 켜고 끄기: src/lib/flags.ts의 LIQUID_PROFILE_CARD.

import { useMemo, type CSSProperties, type ReactNode } from "react";
import { GlassLayer, type GlassOptics } from "@/components/liquid-glass";
import type { Design } from "@/lib/types";

const SHADOW = "0 24px 48px -24px rgba(20,20,50,0.3)";

export function LiquidProfileCard({
  design: d,
  className,
  style,
  children,
}: {
  design: Design;
  className: string;
  style: CSSProperties;
  children: ReactNode;
}) {
  const tint = Math.min(1, Math.max(0, d.cardOpacity / 100));
  const blur = d.blur ? 18 : 0;
  const optics = useMemo<GlassOptics>(() => {
    const line = d.borderWidth
      ? { borderColor: d.cardBorder, borderAlpha: d.blur ? 0.45 : 1, borderWidth: d.borderWidth }
      : { borderAlpha: 0 };
    return {
      // 카드(GlassCard)와 같은 굴절: 가장자리에서만 안쪽으로 살짝 휜다
      bendMode: "radial",
      refraction: 1,
      bendDepth: 0.7,
      bendCurve: 12,
      dispersion: 0,
      magnify: 0,
      frostMix: 1,
      frostEdge: 1,
      saturation: d.blur ? 1.4 : 1,
      light: 0,
      cursorLight: false,
      shadow: 0,
      outlineAlpha: 0,
      tintColor: d.cardBg,
      ...line,
      // 어두운 화면 설정이어도 사용자가 고른 색을 그대로 쓴다
      dark: { tintColor: d.cardBg, tint, borderColor: d.cardBorder, borderAlpha: line.borderAlpha, outlineAlpha: 0 },
    };
  }, [d.blur, d.borderWidth, d.cardBorder, d.cardBg, tint]);

  return (
    <article data-glass-host="" className={`relative isolate ${className}`} style={style}>
      {/* GlassLayer는 host의 첫 자식이어야 한다. 끌어당기기(pull)는 끈다: 카드는 버튼이 아니다. */}
      <GlassLayer material="clear" tint={tint} blur={blur} pull={false} optics={optics} />
      {/* 그림자는 유리 아래 CSS로 (유리가 그려지면 host의 box-shadow는 빠진다) */}
      {d.shadow && (
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit]" style={{ zIndex: -2, boxShadow: SHADOW }} />
      )}
      {children}
    </article>
  );
}
