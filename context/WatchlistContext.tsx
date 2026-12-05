"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { supabase } from "@/lib/supabase";
import { showToast } from "@/lib/toast";

export interface WatchlistSavedItem {
  symbol: string;
  name: string;
  targetBuyPrice: number | null;
}

interface WatchlistContextType {
  watchlist: WatchlistSavedItem[];
  isLoading: boolean;
  addToWatchlist: (symbol: string, name: string, targetBuyPrice?: number | null) => Promise<void>;
  removeFromWatchlist: (symbol: string) => Promise<void>;
  updateTargetPrice: (symbol: string, price: number | null) => Promise<void>;
  isInWatchlist: (symbol: string) => boolean;
}

const WatchlistContext = createContext<WatchlistContextType | undefined>(undefined);

function userWatchlistKey(userId: string): string {
  return `stockwise_user_watchlist_${userId}`;
}

function userSyncedWatchlistKey(userId: string): string {
  return `stockwise_synced_wl_${userId}`;
}

function readJsonLocal<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonLocal(key: string, value: unknown): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* ignore quota errors */
  }
}

export function WatchlistProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading: isAuthLoading, isConfigured } = useAuth();
  const [watchlist, setWatchlist] = useState<WatchlistSavedItem[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const persistLocally = useCallback(
    (nextList: WatchlistSavedItem[], currentUserId?: string | null) => {
      const uid = currentUserId !== undefined ? currentUserId : user?.id;
      if (uid) {
        writeJsonLocal(userWatchlistKey(uid), nextList);
      } else {
        writeJsonLocal("stockwise_watchlist", nextList);
      }
    },
    [user?.id]
  );

  const markSymbolSynced = useCallback((userId: string, symbol: string) => {
    const synced = new Set(readJsonLocal<string[]>(userSyncedWatchlistKey(userId), []));
    synced.add(symbol.toUpperCase());
    writeJsonLocal(userSyncedWatchlistKey(userId), Array.from(synced));
  }, []);

  // Load watchlist once Auth has finished initializing
  const loadWatchlist = useCallback(async () => {
    if (isAuthLoading) return;
    setIsLoading(true);

    if (user && supabase && isConfigured) {
      const uid = user.id;
      const localUserBackup = readJsonLocal<WatchlistSavedItem[]>(userWatchlistKey(uid), []);
      const previouslySynced = new Set(readJsonLocal<string[]>(userSyncedWatchlistKey(uid), []));

      try {
        const { data, error } = await supabase
          .from("watchlist")
          .select("*")
          .order("created_at", { ascending: true });

        if (error) {
          console.error("Error fetching watchlist from Supabase:", error);
          setWatchlist(localUserBackup);
        } else {
          const remoteSymbols = new Set<string>();
          const mappedRemote: WatchlistSavedItem[] = (data || []).map((item) => {
            const sym = String(item.symbol || "").toUpperCase();
            remoteSymbols.add(sym);
            return {
              symbol: sym,
              name: item.name || sym,
              targetBuyPrice:
                item.target_buy_price !== null && item.target_buy_price !== undefined
                  ? Number(item.target_buy_price)
                  : null,
            };
          });

          const updatedSynced = new Set(previouslySynced);
          for (const sym of remoteSymbols) updatedSynced.add(sym);

          // Migrate guest watchlist on first sign-in if cloud & user backup are empty
          const pendingToPush: WatchlistSavedItem[] = [];
          const guestList = readJsonLocal<WatchlistSavedItem[]>("stockwise_watchlist", []);
          if (guestList.length > 0 && mappedRemote.length === 0 && localUserBackup.length === 0) {
            for (const g of guestList) {
              pendingToPush.push({ ...g, symbol: g.symbol.toUpperCase() });
            }
            if (typeof window !== "undefined") {
              try {
                localStorage.removeItem("stockwise_watchlist");
              } catch {
                /* ignore */
              }
            }
          }

          // Reconcile any local user items that haven't synced to Supabase yet
          for (const item of localUserBackup) {
            const sym = item.symbol.toUpperCase();
            if (!remoteSymbols.has(sym) && !previouslySynced.has(sym)) {
              pendingToPush.push({ ...item, symbol: sym });
            }
          }

          // Push pending items to Supabase in background
          for (const item of pendingToPush) {
            const { error: insErr } = await supabase.from("watchlist").upsert(
              {
                user_id: uid,
                symbol: item.symbol,
                name: item.name || item.symbol,
                target_buy_price: item.targetBuyPrice,
              },
              { onConflict: "user_id,symbol" }
            );
            if (!insErr) updatedSynced.add(item.symbol);
          }

          writeJsonLocal(userSyncedWatchlistKey(uid), Array.from(updatedSynced));

          const combined = [...mappedRemote, ...pendingToPush];
          setWatchlist(combined);
          writeJsonLocal(userWatchlistKey(uid), combined);
        }
      } catch (err) {
        console.error("Supabase watchlist error:", err);
        setWatchlist(localUserBackup);
      }
    } else {
      // Guest mode
      const saved = readJsonLocal<WatchlistSavedItem[]>("stockwise_watchlist", []);
      setWatchlist(saved);
    }

    setIsLoaded(true);
    setIsLoading(false);
  }, [user, isAuthLoading, isConfigured]);

  useEffect(() => {
    loadWatchlist();
  }, [loadWatchlist]);

  // Keep Guest mode localStorage synchronized after initial load
  useEffect(() => {
    if (isLoaded && !isAuthLoading && !user) {
      writeJsonLocal("stockwise_watchlist", watchlist);
    }
  }, [watchlist, isLoaded, isAuthLoading, user]);

  const addToWatchlist = async (
    symbol: string,
    name: string,
    targetBuyPrice: number | null = null
  ) => {
    const cleanSym = symbol.trim().toUpperCase();
    if (!cleanSym || watchlist.some((item) => item.symbol.toUpperCase() === cleanSym)) return;

    const newItem: WatchlistSavedItem = {
      symbol: cleanSym,
      name: name || cleanSym,
      targetBuyPrice,
    };

    setWatchlist((prev) => {
      const next = [...prev, newItem];
      persistLocally(next);
      return next;
    });

    if (user && supabase && isConfigured) {
      try {
        const { error } = await supabase.from("watchlist").upsert(
          {
            user_id: user.id,
            symbol: newItem.symbol,
            name: newItem.name,
            target_buy_price: newItem.targetBuyPrice,
          },
          { onConflict: "user_id,symbol" }
        );
        if (!error) {
          markSymbolSynced(user.id, newItem.symbol);
        } else {
          console.error("Supabase add watchlist error:", error);
        }
      } catch (err) {
        console.error("Supabase add watchlist error:", err);
      }
    }
    showToast(`Added ${newItem.symbol} to Watchlist · เพิ่มเข้ารายการจับตาแล้ว`, "success");
  };

  const removeFromWatchlist = async (symbol: string) => {
    const cleanSym = symbol.trim().toUpperCase();
    setWatchlist((prev) => {
      const next = prev.filter((item) => item.symbol.toUpperCase() !== cleanSym);
      persistLocally(next);
      return next;
    });

    if (user && supabase && isConfigured) {
      try {
        const { error } = await supabase
          .from("watchlist")
          .delete()
          .eq("symbol", cleanSym)
          .eq("user_id", user.id);
        if (error) {
          console.error("Supabase remove watchlist error:", error);
        }
      } catch (err) {
        console.error("Supabase remove watchlist error:", err);
      }
    }
    showToast(`Removed ${cleanSym} from Watchlist · ลบออกจากรายการจับตาแล้ว`, "info");
  };

  const updateTargetPrice = async (symbol: string, price: number | null) => {
    const cleanSym = symbol.trim().toUpperCase();
    setWatchlist((prev) => {
      const next = prev.map((item) =>
        item.symbol.toUpperCase() === cleanSym ? { ...item, targetBuyPrice: price } : item
      );
      persistLocally(next);
      return next;
    });

    if (user && supabase && isConfigured) {
      try {
        const { error } = await supabase
          .from("watchlist")
          .update({ target_buy_price: price })
          .eq("symbol", cleanSym)
          .eq("user_id", user.id);
        if (error) {
          console.error("Supabase update target price error:", error);
        }
      } catch (err) {
        console.error("Supabase update target price error:", err);
      }
    }
  };

  const isInWatchlist = (symbol: string) => {
    const cleanSym = symbol.trim().toUpperCase();
    return watchlist.some((item) => item.symbol.toUpperCase() === cleanSym);
  };

  return (
    <WatchlistContext.Provider
      value={{
        watchlist,
        isLoading,
        addToWatchlist,
        removeFromWatchlist,
        updateTargetPrice,
        isInWatchlist,
      }}
    >
      {children}
    </WatchlistContext.Provider>
  );
}

export function useWatchlist() {
  const context = useContext(WatchlistContext);
  if (context === undefined) {
    throw new Error("useWatchlist must be used within a WatchlistProvider");
  }
  return context;
}
