import type { ReactNode } from "react";

export interface NavItem {
  label: string;
  /** Short Thai helper label shown under the English label */
  labelTh: string;
  href: string;
  icon: ReactNode;
}

const iconProps = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

/** Single source of truth for app navigation (Sidebar + BottomNav). */
export const NAV_ITEMS: NavItem[] = [
  {
    label: "Dashboard",
    labelTh: "ภาพรวม",
    href: "/",
    icon: (
      <svg {...iconProps}>
        <rect x="3" y="3" width="7" height="7" rx="1.5" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" />
        <rect x="14" y="14" width="7" height="7" rx="1.5" />
      </svg>
    ),
  },
  {
    label: "Portfolio",
    labelTh: "พอร์ตของฉัน",
    href: "/portfolio",
    icon: (
      <svg {...iconProps}>
        <rect x="2" y="7" width="20" height="14" rx="2" />
        <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2" />
        <path d="M2 13h20" />
      </svg>
    ),
  },
  {
    label: "Transactions",
    labelTh: "รายการซื้อขาย",
    href: "/transactions",
    icon: (
      <svg {...iconProps}>
        <path d="M7 4v16" />
        <path d="m3 8 4-4 4 4" />
        <path d="M17 20V4" />
        <path d="m21 16-4 4-4-4" />
      </svg>
    ),
  },
  {
    label: "Watchlist",
    labelTh: "หุ้นที่จับตา",
    href: "/watchlist",
    icon: (
      <svg {...iconProps}>
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    ),
  },
  {
    label: "Market Cap",
    labelTh: "อันดับมูลค่าตลาด",
    href: "/market-cap",
    icon: (
      <svg {...iconProps}>
        <line x1="18" y1="20" x2="18" y2="10" />
        <line x1="12" y1="20" x2="12" y2="4" />
        <line x1="6" y1="20" x2="6" y2="14" />
      </svg>
    ),
  },
  {
    label: "Analytics",
    labelTh: "วิเคราะห์",
    href: "/analytics",
    icon: (
      <svg {...iconProps}>
        <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
        <path d="M22 12A10 10 0 0 0 12 2v10z" />
      </svg>
    ),
  },
  {
    label: "News",
    labelTh: "ข่าว",
    href: "/news",
    icon: (
      <svg {...iconProps}>
        <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2V9c0-1.1.9-2 2-2h2" />
        <path d="M18 14h-8" />
        <path d="M15 18h-5" />
        <path d="M10 6h8v4h-8V6Z" />
      </svg>
    ),
  },
];

export function isNavActive(pathname: string | null, href: string) {
  if (!pathname) return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

