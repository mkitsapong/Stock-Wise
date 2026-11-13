"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Session = { start: number; end: number }; // minutes since midnight (local exchange time)

interface Market {
  code: string;
  nameTh: string;
  timeZone: string;
  sessions: Session[];
}

/** Regular trading hours. Public holidays are not accounted for. */
const MARKETS: Market[] = [
  {
    code: "US",
    nameTh: "ตลาดสหรัฐ",
    timeZone: "America/New_York",
    sessions: [{ start: 9 * 60 + 30, end: 16 * 60 }],
  },
  {
    code: "SET",
    nameTh: "ตลาดไทย",
    timeZone: "Asia/Bangkok",
    sessions: [
      { start: 10 * 60, end: 12 * 60 + 30 },
      { start: 14 * 60 + 30, end: 16 * 60 + 30 },
    ],
  },
];

function isMarketOpen(market: Market, now: Date) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: market.timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const weekday = get("weekday");
  if (weekday === "Sat" || weekday === "Sun") return false;
  const minutes = Number(get("hour")) * 60 + Number(get("minute"));
  return market.sessions.some((s) => minutes >= s.start && minutes < s.end);
}

export default function MarketStatus({ className }: { className?: string }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0); // defer so server & client markup match
    const id = setInterval(tick, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  if (!now) return null;

  return (
    <div className={cn("flex items-center gap-2 flex-wrap", className)}>
      {MARKETS.map((m) => {
        const open = isMarketOpen(m, now);
        return (
          <span
            key={m.code}
            title={`${m.nameTh} ${open ? "เปิดทำการ" : "ปิดทำการ"} (regular hours, holidays not included)`}
            className={cn(
              "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold whitespace-nowrap",
              open
                ? "bg-profit/10 text-profit border-profit/20"
                : "bg-muted-bg text-muted border-border"
            )}
          >
            <span
              className={cn("w-1.5 h-1.5 rounded-full", open ? "bg-profit animate-pulse" : "bg-muted")}
            />
            {m.code} {open ? "Open" : "Closed"}
          </span>
        );
      })}
    </div>
  );
}

