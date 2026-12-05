"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  /** Show the "StockWise" wordmark next to the emblem */
  showText?: boolean;
  /** Show the subtle subtitle under the wordmark */
  showTagline?: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: { box: "w-8 h-8", svg: 32, title: "text-base", sub: "text-[9px]" },
  md: { box: "w-9 h-9", svg: 36, title: "text-[18px]", sub: "text-[9.5px]" },
  lg: { box: "w-11 h-11", svg: 44, title: "text-xl", sub: "text-[10px]" },
};

export default function BrandLogo({
  showText = true,
  showTagline = true,
  size = "md",
  className,
}: BrandLogoProps) {
  const uid = useId().replace(/:/g, "");
  const s = SIZE_MAP[size];

  const bgId = `sw-bg-${uid}`;
  const rimId = `sw-rim-${uid}`;
  const lineId = `sw-line-${uid}`;
  const barId = `sw-bar-${uid}`;
  const glowId = `sw-glow-${uid}`;

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none group", className)}>
      {/* Custom StockWise Fintech Emblem */}
      <div
        className={cn(
          s.box,
          "relative flex-shrink-0 rounded-[11px] shadow-md shadow-indigo-500/20 transition-transform duration-200 group-hover:scale-[1.04]"
        )}
      >
        <svg
          width={s.svg}
          height={s.svg}
          viewBox="0 0 40 40"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={bgId} x1="4" y1="2" x2="36" y2="38" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#1e1b4b" />
              <stop offset="55%" stopColor="#312e81" />
              <stop offset="100%" stopColor="#4f46e5" />
            </linearGradient>
            <linearGradient id={rimId} x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#a5b4fc" stopOpacity="0.65" />
              <stop offset="50%" stopColor="#818cf8" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0.45" />
            </linearGradient>
            <linearGradient id={barId} x1="0" y1="16" x2="0" y2="33" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#c7d2fe" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#6366f1" stopOpacity="0.06" />
            </linearGradient>
            <linearGradient id={lineId} x1="8" y1="28" x2="32" y2="11" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#e0e7ff" />
              <stop offset="55%" stopColor="#ffffff" />
              <stop offset="100%" stopColor="#34d399" />
            </linearGradient>
            <radialGradient id={glowId} cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(30 11) rotate(135) scale(14)">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#34d399" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Squircle Base */}
          <rect x="1" y="1" width="38" height="38" rx="10.5" fill={`url(#${bgId})`} />
          {/* Subtle top-right emerald aura */}
          <rect x="1" y="1" width="38" height="38" rx="10.5" fill={`url(#${glowId})`} />
          {/* Precision Glass Rim */}
          <rect x="1.5" y="1.5" width="37" height="37" rx="10" stroke={`url(#${rimId})`} strokeWidth="1" />

          {/* Ascending Volume / Candlestick Bars */}
          <rect x="9" y="24" width="3.5" height="7" rx="1.5" fill={`url(#${barId})`} />
          <rect x="15.5" y="19.5" width="3.5" height="11.5" rx="1.5" fill={`url(#${barId})`} />
          <rect x="22" y="22" width="3.5" height="9" rx="1.5" fill={`url(#${barId})`} />
          <rect x="28.5" y="15" width="3.5" height="16" rx="1.5" fill={`url(#${barId})`} />

          {/* Dynamic Rising "W" Growth Line */}
          <path
            d="M8.5 24.5L14.5 18.5L20 22.5L29.5 12"
            stroke={`url(#${lineId})`}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Emerald Peak Beacon */}
          <circle cx="30" cy="11.5" r="3" fill="#34d399" />
          <circle cx="30" cy="11.5" r="1.2" fill="#ecfdf5" />
        </svg>
      </div>

      {/* Wordmark */}
      {showText && (
        <div className="flex flex-col leading-none min-w-0">
          <div className={cn(s.title, "font-extrabold tracking-tight flex items-baseline")}>
            <span className="text-sidebar-active">Stock</span>
            <span className="bg-gradient-to-r from-indigo-500 via-violet-500 to-emerald-400 bg-clip-text text-transparent">
              Wise
            </span>
          </div>
          {showTagline && (
            <span
              className={cn(
                s.sub,
                "font-mono font-semibold uppercase tracking-[0.18em] text-muted/80 mt-0.5"
              )}
            >
              Portfolio
            </span>
          )}
        </div>
      )}
    </div>
  );
}
