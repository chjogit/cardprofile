"use client";

// 프로젝트용 GlassButton. Liquid Glass의 GlassButton과 같은 구성(UI SDK Button + GlassLayer)이지만,
// 그림자가 주변과 어울리도록 GlassLayer의 optics(문서에 있는 조정 값)로 그림자만 약하게 한다.
// 엔진·셰이더 파일은 건드리지 않는다. 원본: src/components/liquid-glass/glass-button.tsx

import { Button } from "@ui-sdk/react/button";
import { Children, cloneElement, type ComponentProps, type ReactElement, type ReactNode } from "react";
import { GlassLayer, GlassSwap, type GlassMaterial, type GlassOptics } from "@/components/liquid-glass";

export type GlassButtonSize = "sm" | "md" | "lg";

export type GlassButtonProps = {
  children?: ReactNode;
  material?: GlassMaterial;
  size?: GlassButtonSize;
  icon?: ReactNode;
  iconPosition?: "start" | "end";
  asChild?: boolean;
  className?: string;
} & Omit<ComponentProps<typeof Button>, "children" | "className" | "render">;

/** 그림자: 원래의 35% 세기, 더 좁게, 버튼 가까이 */
export const SOFT_SHADOW: GlassOptics = { shadow: 0.35, shadowSoftness: 0.7, shadowOffset: 0.5 };

const sizes: Record<GlassButtonSize, string> = {
  sm: "h-8 gap-1.5 px-4 text-[13px] [&_svg]:size-3.5",
  md: "h-10 gap-2 px-5 text-sm [&_svg]:size-4",
  lg: "h-12 gap-2 px-6 text-[15px] [&_svg]:size-[18px]",
};

// WebGL2가 없을 때(그리고 첫 화면)의 모습
const fallback: Record<GlassMaterial, string> = {
  clear:
    "border border-black/10 bg-white/60 text-neutral-900 backdrop-blur-md data-[glass-tone=dark]:text-white data-[glass-tone=light]:text-neutral-900",
  tinted: "",
};

export function GlassButton({
  children,
  material = "clear",
  size = "md",
  icon,
  iconPosition = "start",
  asChild = false,
  className = "",
  type = "button",
  ...rest
}: GlassButtonProps) {
  const classes = `inline-flex shrink-0 cursor-pointer items-center justify-center rounded-full font-semibold whitespace-nowrap select-none outline-none focus-visible:ring-2 focus-visible:ring-[#3291FF] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40 aria-disabled:opacity-40 [&_svg]:shrink-0 ${sizes[size]} ${fallback[material]}`;
  const content = (label: ReactNode) => (
    <>
      <GlassLayer material={material} optics={SOFT_SHADOW} />
      {icon && iconPosition === "start" && <GlassSwap>{icon}</GlassSwap>}
      {label !== undefined && label !== null && label !== false && <GlassSwap>{label}</GlassSwap>}
      {icon && iconPosition === "end" && <GlassSwap>{icon}</GlassSwap>}
    </>
  );
  if (asChild) {
    const child = Children.only(children) as ReactElement<{ className?: string; children?: ReactNode }>;
    return cloneElement(
      child,
      { ...rest, "data-glass-host": "", className: `${classes} ${child.props.className ?? ""} ${className}` } as Record<string, unknown>,
      content(child.props.children),
    );
  }
  return (
    <Button data-glass-host="" type={type} className={`${classes} ${className}`} {...rest}>
      {content(children)}
    </Button>
  );
}
