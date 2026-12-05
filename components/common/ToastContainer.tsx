"use client";

import { useEffect, useState } from "react";
import { subscribeToasts, type ToastItem } from "@/lib/toast";
import { cn } from "@/lib/utils";

export default function ToastContainer() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    return subscribeToasts((item) => {
      setToasts((prev) => [...prev.slice(-2), item]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, 2800);
    });
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed top-20 right-4 z-[70] flex flex-col gap-2 pointer-events-none max-w-sm"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
          className={cn(
            "pointer-events-auto flex items-center gap-2.5 px-4 py-2.5 rounded-xl border backdrop-blur-xl shadow-xl text-xs font-semibold text-left animate-fade-in-up cursor-pointer",
            t.variant === "success" &&
              "bg-card-bg/95 border-profit/30 text-foreground",
            t.variant === "info" &&
              "bg-card-bg/95 border-accent/30 text-foreground",
            t.variant === "error" &&
              "bg-card-bg/95 border-loss/30 text-foreground"
          )}
        >
          <span
            className={cn(
              "w-2 h-2 rounded-full shrink-0",
              t.variant === "success" && "bg-profit",
              t.variant === "info" && "bg-accent",
              t.variant === "error" && "bg-loss"
            )}
          />
          <span>{t.message}</span>
        </button>
      ))}
    </div>
  );
}
