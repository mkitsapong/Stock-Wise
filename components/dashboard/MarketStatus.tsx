"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Session = { start: number; end: number }; // minutes since midnight (local exchange time)

const US_MARKET = {
  code: "US",
  nameTh: "ตลาดหุ้นสหรัฐฯ (NYSE / NASDAQ)",
  timeZone: "America/New_York",
  sessions: [{ start: 9 * 60 + 30, end: 16 * 60 }] as Session[],
};

/** Official NYSE / NASDAQ full-day closures (2025–2027). */
const US_HOLIDAYS: Record<string, string> = {
  // 2025
  "2025-01-01": "New Year's Day",
  "2025-01-09": "National Day of Mourning",
  "2025-01-20": "Martin Luther King Jr. Day",
  "2025-02-17": "Presidents' Day",
  "2025-04-18": "Good Friday",
  "2025-05-26": "Memorial Day",
  "2025-06-19": "Juneteenth",
  "2025-07-04": "Independence Day",
  "2025-09-01": "Labor Day",
  "2025-11-27": "Thanksgiving Day",
  "2025-12-25": "Christmas Day",
  // 2026
  "2026-01-01": "New Year's Day",
  "2026-01-19": "Martin Luther King Jr. Day",
  "2026-02-16": "Presidents' Day",
  "2026-04-03": "Good Friday",
  "2026-05-25": "Memorial Day",
  "2026-06-19": "Juneteenth",
  "2026-07-03": "Independence Day (Observed)",
  "2026-09-07": "Labor Day",
  "2026-11-26": "Thanksgiving Day",
  "2026-12-25": "Christmas Day",
  // 2027
  "2027-01-01": "New Year's Day",
  "2027-01-18": "Martin Luther King Jr. Day",
  "2027-02-15": "Presidents' Day",
  "2027-03-26": "Good Friday",
  "2027-05-31": "Memorial Day",
  "2027-06-18": "Juneteenth (Observed)",
  "2027-07-05": "Independence Day (Observed)",
  "2027-09-06": "Labor Day",
  "2027-11-25": "Thanksgiving Day",
  "2027-12-24": "Christmas Day (Observed)",
};

function getUSMarketState(now: Date): { open: boolean; holidayName?: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: US_MARKET.timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const isoDate = `${get("year")}-${get("month")}-${get("day")}`;
  const weekday = get("weekday");

  const holidayName = US_HOLIDAYS[isoDate];
  if (holidayName) return { open: false, holidayName };
  if (weekday === "Sat" || weekday === "Sun") return { open: false };

  const minutes = Number(get("hour")) * 60 + Number(get("minute"));
  const open = US_MARKET.sessions.some((s) => minutes >= s.start && minutes < s.end);
  return { open };
}

export default function MarketStatus({ className }: { className?: string }) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const tick = () => setNow(new Date());
    const first = setTimeout(tick, 0);
    const id = setInterval(tick, 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  if (!now) return null;

  const { open, holidayName } = getUSMarketState(now);
  const statusText = open ? "Open" : holidayName ? "Holiday" : "Closed";
  const tooltip = holidayName
    ? `${US_MARKET.nameTh} ปิดทำการ (${holidayName})`
    : `${US_MARKET.nameTh} ${open ? "เปิดทำการ" : "ปิดทำการ"}`;

  return (
    <div className={cn("flex items-center gap-2 flex-wrap", className)}>
      <span
        title={tooltip}
        className={cn(
          "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold whitespace-nowrap",
          open
            ? "bg-profit/10 text-profit border-profit/20"
            : "bg-muted-bg text-muted border-border"
        )}
      >
        <span
          className={cn(
            "w-1.5 h-1.5 rounded-full",
            open ? "bg-profit animate-pulse" : "bg-muted"
          )}
        />
        US Market {statusText}
      </span>
    </div>
  );
}
