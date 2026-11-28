"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

type Session = { start: number; end: number }; // minutes since midnight (local exchange time)

interface Market {
  code: "US" | "SET";
  nameTh: string;
  timeZone: string;
  sessions: Session[];
}

const MARKETS: Market[] = [
  {
    code: "US",
    nameTh: "ตลาดสหรัฐ (NYSE/NASDAQ)",
    timeZone: "America/New_York",
    sessions: [{ start: 9 * 60 + 30, end: 16 * 60 }],
  },
  {
    code: "SET",
    nameTh: "ตลาดหุ้นไทย (SET)",
    timeZone: "Asia/Bangkok",
    sessions: [
      { start: 10 * 60, end: 12 * 60 + 30 },
      { start: 14 * 60 + 30, end: 16 * 60 + 30 },
    ],
  },
];

/** Official NYSE full-day closures (2025–2027). */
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

/** Official Stock Exchange of Thailand (SET) holidays (2025–2027). */
const SET_HOLIDAYS: Record<string, string> = {
  // 2025
  "2025-01-01": "New Year's Day · วันขึ้นปีใหม่",
  "2025-02-12": "Makha Bucha Day · วันมาฆบูชา",
  "2025-04-07": "Chakri Memorial Day (Sub.) · ชดเชยวันจักรี",
  "2025-04-14": "Songkran Festival · วันสงกรานต์",
  "2025-04-15": "Songkran Festival · วันสงกรานต์",
  "2025-05-01": "National Labour Day · วันแรงงาน",
  "2025-05-05": "Coronation Day (Sub.) · ชดเชยวันฉัตรมงคล",
  "2025-05-12": "Visakha Bucha Day (Sub.) · ชดเชยวันวิสาขบูชา",
  "2025-06-02": "Bridge Holiday · วันหยุดพิเศษ",
  "2025-06-03": "H.M. Queen's Birthday · วันเฉลิมฯ พระราชินี",
  "2025-07-10": "Asanha Bucha Day · วันอาสาฬหบูชา",
  "2025-07-28": "H.M. King's Birthday · วันเฉลิมฯ ร.10",
  "2025-08-11": "Bridge Holiday · วันหยุดพิเศษ",
  "2025-08-12": "H.M. Queen Mother's Birthday · วันแม่แห่งชาติ",
  "2025-10-13": "King Bhumibol Memorial Day · วันนวมินทรมหาราช",
  "2025-10-23": "Chulalongkorn Day · วันปิยมหาราช",
  "2025-12-05": "King Bhumibol's Birthday · วันพ่อแห่งชาติ",
  "2025-12-10": "Constitution Day · วันรัฐธรรมนูญ",
  "2025-12-31": "New Year's Eve · วันสิ้นปี",
  // 2026
  "2026-01-01": "New Year's Day · วันขึ้นปีใหม่",
  "2026-01-02": "Special Holiday · วันหยุดพิเศษ",
  "2026-03-03": "Makha Bucha Day · วันมาฆบูชา",
  "2026-04-06": "Chakri Memorial Day · วันจักรี",
  "2026-04-13": "Songkran Festival · วันสงกรานต์",
  "2026-04-14": "Songkran Festival · วันสงกรานต์",
  "2026-04-15": "Songkran Festival · วันสงกรานต์",
  "2026-05-01": "National Labour Day · วันแรงงาน",
  "2026-05-04": "Coronation Day · วันฉัตรมงคล",
  "2026-06-01": "Visakha Bucha Day (Sub.) · ชดเชยวันวิสาขบูชา",
  "2026-06-03": "H.M. Queen's Birthday · วันเฉลิมฯ พระราชินี",
  "2026-07-28": "H.M. King's Birthday · วันเฉลิมฯ ร.10",
  "2026-07-29": "Asanha Bucha Day · วันอาสาฬหบูชา",
  "2026-08-12": "H.M. Queen Mother's Birthday · วันแม่แห่งชาติ",
  "2026-10-13": "King Bhumibol Memorial Day · วันนวมินทรมหาราช",
  "2026-10-23": "Chulalongkorn Day · วันปิยมหาราช",
  "2026-12-07": "King Bhumibol's Birthday (Sub.) · ชดเชยวันพ่อแห่งชาติ",
  "2026-12-10": "Constitution Day · วันรัฐธรรมนูญ",
  "2026-12-31": "New Year's Eve · วันสิ้นปี",
  // 2027
  "2027-01-01": "New Year's Day · วันขึ้นปีใหม่",
  "2027-02-22": "Makha Bucha Day (Sub.) · ชดเชยวันมาฆบูชา",
  "2027-04-06": "Chakri Memorial Day · วันจักรี",
  "2027-04-13": "Songkran Festival · วันสงกรานต์",
  "2027-04-14": "Songkran Festival · วันสงกรานต์",
  "2027-04-15": "Songkran Festival · วันสงกรานต์",
  "2027-05-03": "National Labour Day (Sub.) · ชดเชยวันแรงงาน",
  "2027-05-04": "Coronation Day · วันฉัตรมงคล",
  "2027-05-20": "Visakha Bucha Day · วันวิสาขบูชา",
  "2027-06-03": "H.M. Queen's Birthday · วันเฉลิมฯ พระราชินี",
  "2027-07-19": "Asanha Bucha Day (Sub.) · ชดเชยวันอาสาฬหบูชา",
  "2027-07-28": "H.M. King's Birthday · วันเฉลิมฯ ร.10",
  "2027-08-12": "H.M. Queen Mother's Birthday · วันแม่แห่งชาติ",
  "2027-10-13": "King Bhumibol Memorial Day · วันนวมินทรมหาราช",
  "2027-10-25": "Chulalongkorn Day (Sub.) · ชดเชยวันปิยมหาราช",
  "2027-12-06": "King Bhumibol's Birthday (Sub.) · ชดเชยวันพ่อแห่งชาติ",
  "2027-12-10": "Constitution Day · วันรัฐธรรมนูญ",
  "2027-12-31": "New Year's Eve · วันสิ้นปี",
};

function getMarketState(
  market: Market,
  now: Date
): { open: boolean; holidayName?: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: market.timeZone,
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

  const holidayMap = market.code === "US" ? US_HOLIDAYS : SET_HOLIDAYS;
  const holidayName = holidayMap[isoDate];
  if (holidayName) {
    return { open: false, holidayName };
  }

  if (weekday === "Sat" || weekday === "Sun") {
    return { open: false };
  }

  const minutes = Number(get("hour")) * 60 + Number(get("minute"));
  const open = market.sessions.some((s) => minutes >= s.start && minutes < s.end);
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

  return (
    <div className={cn("flex items-center gap-2 flex-wrap", className)}>
      {MARKETS.map((m) => {
        const { open, holidayName } = getMarketState(m, now);
        const statusText = open ? "Open" : holidayName ? "Holiday" : "Closed";
        const tooltip = holidayName
          ? `${m.nameTh} ปิดทำการ (${holidayName})`
          : `${m.nameTh} ${open ? "เปิดทำการ" : "ปิดทำการ"}`;

        return (
          <span
            key={m.code}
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
            {m.code} {statusText}
          </span>
        );
      })}
    </div>
  );
}
