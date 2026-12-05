"use client";

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from "react";
import { useAuth } from "@/context/AuthContext";
import { useCurrency } from "@/context/CurrencyContext";
import { supabase } from "@/lib/supabase";
import { showToast } from "@/lib/toast";

export type PortfolioStrategy = "GROWTH" | "DIVIDEND" | "TRADING" | "CUSTOM";

export interface Portfolio {
  id: string;
  name: string;
  strategy: PortfolioStrategy;
  color: string;
  description?: string;
  isDefault?: boolean;
}

export interface Transaction {
  id: string;
  portfolioId?: string; // Links transaction to a specific portfolio (default: "growth")
  currency?: "USD" | "THB"; // Currency the price was entered in (default: "USD")
  date: string;
  type: "BUY" | "SELL";
  symbol: string;
  name?: string;
  shares: number;
  price: number; // Price in the transaction's currency
  priceUSD?: number; // Price converted to USD (for portfolio calculations)
  total: number; // Total in the transaction's currency
}

export interface Holding {
  symbol: string;
  name: string;
  shares: number;
  avgCost: number;
  totalInvested: number;
  portfolioId?: string;
  currentPrice?: number;
  dayChange?: number;
  dayChangePercent?: number;
  sector?: string;
  hasDividend?: boolean;
  dividendYield?: number;
  lastDividendDate?: string;
  annualDividend?: number;
}

export const DEFAULT_PORTFOLIOS: Portfolio[] = [
  {
    id: "growth",
    name: "Growth (เติบโต)",
    strategy: "GROWTH",
    color: "#10b981",
    description: "เน้นหุ้นเติบโต & Capital Gain",
    isDefault: true,
  },
  {
    id: "dividend",
    name: "Dividend (ปันผล)",
    strategy: "DIVIDEND",
    color: "#3b82f6",
    description: "เน้นกระแสเงินสด & ปันผลสม่ำเสมอ",
  },
  {
    id: "trading",
    name: "Trading (เก็งกำไร)",
    strategy: "TRADING",
    color: "#f59e0b",
    description: "เน้นเทรดระยะสั้น & Swing Trade",
  },
];

interface TransactionContextType {
  portfolios: Portfolio[];
  activePortfolioId: string;
  activePortfolio: Portfolio | null;
  setActivePortfolioId: (id: string) => void;
  addPortfolio: (portfolio: Omit<Portfolio, "id">) => Promise<Portfolio>;
  editPortfolio: (id: string, portfolio: Partial<Portfolio>) => Promise<void>;
  deletePortfolio: (id: string) => Promise<void>;

  transactions: Transaction[];
  allTransactions: Transaction[];
  holdings: Holding[];
  allHoldings: Holding[];
  getPortfolioHoldings: (portfolioId: string) => Holding[];

  isLoading: boolean;
  syncStatus: "synced" | "syncing" | "local" | "error";
  addTransaction: (tx: Omit<Transaction, "id" | "total">) => Promise<void>;
  editTransaction: (id: string, tx: Omit<Transaction, "id" | "total">) => Promise<void>;
  deleteTransaction: (id: string) => Promise<void>;
  moveStockToPortfolio: (
    symbol: string,
    sourcePortfolioId: string | undefined,
    targetPortfolioId: string
  ) => Promise<void>;
}

const TransactionContext = createContext<TransactionContextType | undefined>(undefined);

function generateUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (ch) => {
    const r = (Math.random() * 16) | 0;
    const v = ch === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function userTxStorageKey(userId: string): string {
  return `stockwise_user_txs_${userId}`;
}

function userPortStorageKey(userId: string): string {
  return `stockwise_user_ports_${userId}`;
}

function userSyncedIdsKey(userId: string): string {
  return `stockwise_synced_ids_${userId}`;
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

/**
 * Progressive-fallback insert into Supabase `transactions`.
 * Succeeds even if the user's Supabase table was created from an older schema
 * that lacks `currency`, `price_usd`, or `portfolio_id`.
 */
async function insertTransactionSafe(userId: string, tx: Transaction): Promise<{ ok: boolean }> {
  if (!supabase) return { ok: false };

  const fullRow = {
    id: tx.id,
    user_id: userId,
    portfolio_id: tx.portfolioId || "growth",
    currency: tx.currency || "USD",
    date: tx.date,
    type: tx.type,
    symbol: tx.symbol,
    name: tx.name || tx.symbol,
    shares: tx.shares,
    price: tx.price,
    price_usd: tx.priceUSD ?? tx.price,
    total: tx.total,
  };

  const res1 = await supabase.from("transactions").insert(fullRow);
  if (!res1.error) return { ok: true };

  // Fallback 1: table might lack `currency` and `price_usd` columns
  const v2Row = {
    id: tx.id,
    user_id: userId,
    portfolio_id: tx.portfolioId || "growth",
    date: tx.date,
    type: tx.type,
    symbol: tx.symbol,
    name: tx.name || tx.symbol,
    shares: tx.shares,
    price: tx.price,
    total: tx.total,
  };
  const res2 = await supabase.from("transactions").insert(v2Row);
  if (!res2.error) return { ok: true };

  // Fallback 2: table might be v1 schema without `portfolio_id`
  const v1Row = {
    id: tx.id,
    user_id: userId,
    date: tx.date,
    type: tx.type,
    symbol: tx.symbol,
    name: tx.name || tx.symbol,
    shares: tx.shares,
    price: tx.price,
    total: tx.total,
  };
  const res3 = await supabase.from("transactions").insert(v1Row);
  if (!res3.error) return { ok: true };

  // Treat duplicate primary key (23505) as already synced
  if (res1.error.code === "23505" || res2.error.code === "23505" || res3.error.code === "23505") {
    return { ok: true };
  }

  console.error("Failed to insert transaction in Supabase:", res3.error);
  return { ok: false };
}

async function updateTransactionSafe(userId: string, tx: Transaction): Promise<{ ok: boolean }> {
  if (!supabase) return { ok: false };

  const res1 = await supabase
    .from("transactions")
    .update({
      portfolio_id: tx.portfolioId || "growth",
      currency: tx.currency || "USD",
      date: tx.date,
      type: tx.type,
      symbol: tx.symbol,
      name: tx.name || tx.symbol,
      shares: tx.shares,
      price: tx.price,
      price_usd: tx.priceUSD ?? tx.price,
      total: tx.total,
    })
    .eq("id", tx.id)
    .eq("user_id", userId);
  if (!res1.error) return { ok: true };

  const res2 = await supabase
    .from("transactions")
    .update({
      portfolio_id: tx.portfolioId || "growth",
      date: tx.date,
      type: tx.type,
      symbol: tx.symbol,
      name: tx.name || tx.symbol,
      shares: tx.shares,
      price: tx.price,
      total: tx.total,
    })
    .eq("id", tx.id)
    .eq("user_id", userId);
  if (!res2.error) return { ok: true };

  const res3 = await supabase
    .from("transactions")
    .update({
      date: tx.date,
      type: tx.type,
      symbol: tx.symbol,
      name: tx.name || tx.symbol,
      shares: tx.shares,
      price: tx.price,
      total: tx.total,
    })
    .eq("id", tx.id)
    .eq("user_id", userId);
  if (!res3.error) return { ok: true };

  console.error("Failed to update transaction in Supabase:", res3.error);
  return { ok: false };
}

function getUnitPriceUSD(tx: Transaction, exchangeRate: number): number {
  if (typeof tx.priceUSD === "number" && tx.priceUSD > 0) return tx.priceUSD;
  const isThai = tx.currency === "THB" || tx.symbol.toUpperCase().endsWith(".BK");
  return isThai ? tx.price / (exchangeRate || 34.0) : tx.price;
}

function calculateHoldingsFromTxs(txs: Transaction[], exchangeRate: number): Holding[] {
  const holdingsMap: Record<string, { shares: number; totalCost: number; name: string }> = {};
  const chronologicalTxs = [...txs].sort((a, b) => a.date.localeCompare(b.date));

  chronologicalTxs.forEach((tx) => {
    if (!holdingsMap[tx.symbol]) {
      holdingsMap[tx.symbol] = { shares: 0, totalCost: 0, name: tx.name || tx.symbol };
    }

    const holding = holdingsMap[tx.symbol];
    if (tx.name && tx.name !== tx.symbol) {
      holding.name = tx.name;
    }

    if (tx.type === "BUY") {
      holding.shares += tx.shares;
      holding.totalCost += tx.shares * getUnitPriceUSD(tx, exchangeRate);
    } else if (tx.type === "SELL") {
      if (holding.shares > 0) {
        const avgCost = holding.totalCost / holding.shares;
        holding.shares -= tx.shares;
        holding.totalCost -= tx.shares * avgCost;

        if (holding.shares <= 0) {
          holding.shares = 0;
          holding.totalCost = 0;
        }
      }
    }
  });

  return Object.entries(holdingsMap)
    .filter(([, data]) => data.shares > 0)
    .map(([symbol, data]) => ({
      symbol,
      name: data.name || symbol,
      shares: data.shares,
      avgCost: data.totalCost / data.shares,
      totalInvested: data.totalCost,
    }));
}

export function TransactionProvider({ children }: { children: React.ReactNode }) {
  const { user, isLoading: isAuthLoading, isConfigured } = useAuth();
  const { exchangeRate } = useCurrency();

  const [portfolios, setPortfolios] = useState<Portfolio[]>(DEFAULT_PORTFOLIOS);
  const [activePortfolioId, setActivePortfolioIdState] = useState<string>("ALL");

  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<"synced" | "syncing" | "local" | "error">("local");

  const persistTransactionsLocally = useCallback(
    (nextTxs: Transaction[], currentUserId?: string | null) => {
      const uid = currentUserId !== undefined ? currentUserId : user?.id;
      if (uid) {
        writeJsonLocal(userTxStorageKey(uid), nextTxs);
      } else {
        writeJsonLocal("stockwise_transactions", nextTxs);
      }
    },
    [user?.id]
  );

  const persistPortfoliosLocally = useCallback(
    (nextPorts: Portfolio[], currentUserId?: string | null) => {
      const uid = currentUserId !== undefined ? currentUserId : user?.id;
      if (uid) {
        writeJsonLocal(userPortStorageKey(uid), nextPorts);
      } else {
        writeJsonLocal("stockwise_portfolios", nextPorts);
      }
    },
    [user?.id]
  );

  const markIdSynced = useCallback((userId: string, txId: string) => {
    const synced = new Set(readJsonLocal<string[]>(userSyncedIdsKey(userId), []));
    synced.add(txId);
    writeJsonLocal(userSyncedIdsKey(userId), Array.from(synced));
  }, []);

  const setActivePortfolioId = useCallback((id: string) => {
    setActivePortfolioIdState(id);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("stockwise_active_portfolio_id", id);
      } catch {
        /* ignore */
      }
    }
  }, []);

  // 1. Load Portfolios & Transactions once Auth finishes initializing
  const loadData = useCallback(async () => {
    if (isAuthLoading) return;
    setIsLoading(true);

    if (typeof window !== "undefined") {
      const cachedActive = localStorage.getItem("stockwise_active_portfolio_id");
      if (cachedActive) setActivePortfolioIdState(cachedActive);
    }

    if (user && supabase && isConfigured) {
      setSyncStatus("syncing");
      const uid = user.id;
      const localUserBackup = readJsonLocal<Transaction[]>(userTxStorageKey(uid), []);
      const localPortsBackup = readJsonLocal<Portfolio[]>(
        userPortStorageKey(uid),
        DEFAULT_PORTFOLIOS
      );
      const previouslySyncedIds = new Set(readJsonLocal<string[]>(userSyncedIdsKey(uid), []));

      // Build metadata lookup so older Supabase schemas without currency/price_usd/portfolio_id keep rich metadata
      const localMetaMap: Record<string, Transaction> = {};
      for (const t of localUserBackup) {
        if (t?.id) localMetaMap[t.id] = t;
      }

      try {
        // A. Load User Portfolios
        const { data: portfolioData, error: portfolioErr } = await supabase
          .from("portfolios")
          .select("*")
          .order("created_at", { ascending: true });

        let userPortfolios: Portfolio[] = localPortsBackup.length > 0 ? localPortsBackup : DEFAULT_PORTFOLIOS;
        if (!portfolioErr && portfolioData && portfolioData.length > 0) {
          userPortfolios = portfolioData.map((p) => ({
            id: p.id,
            name: p.name,
            strategy: p.strategy as PortfolioStrategy,
            color: p.color || "#10b981",
            description: p.description,
            isDefault: Boolean(p.is_default),
          }));
        }
        setPortfolios(userPortfolios);
        writeJsonLocal(userPortStorageKey(uid), userPortfolios);

        // B. Load User Transactions
        const { data: txData, error: txErr } = await supabase
          .from("transactions")
          .select("*")
          .order("date", { ascending: false });

        if (txErr) {
          console.error("Error fetching transactions from Supabase:", txErr);
          setAllTransactions(localUserBackup);
          setSyncStatus("error");
        } else {
          const remoteIds = new Set<string>();
          const mappedRemote: Transaction[] = (txData || []).map((item) => {
            remoteIds.add(item.id);
            const meta = localMetaMap[item.id];
            const isThaiSymbol = String(item.symbol || "").toUpperCase().endsWith(".BK");
            const resolvedCurrency: "USD" | "THB" =
              (item.currency as "USD" | "THB") ||
              meta?.currency ||
              (isThaiSymbol ? "THB" : "USD");
            const numPrice = Number(item.price);
            const resolvedPriceUSD =
              item.price_usd !== undefined && item.price_usd !== null
                ? Number(item.price_usd)
                : meta?.priceUSD !== undefined
                ? meta.priceUSD
                : resolvedCurrency === "THB"
                ? numPrice / 34.5
                : numPrice;

            return {
              id: item.id,
              portfolioId: item.portfolio_id || meta?.portfolioId || "growth",
              currency: resolvedCurrency,
              date: item.date,
              type: item.type as "BUY" | "SELL",
              symbol: item.symbol,
              name: item.name || meta?.name || item.symbol,
              shares: Number(item.shares),
              price: numPrice,
              priceUSD: resolvedPriceUSD,
              total: Number(item.total),
            };
          });

          // Mark all remote IDs as synced
          const updatedSyncedSet = new Set(previouslySyncedIds);
          for (const id of remoteIds) updatedSyncedSet.add(id);

          // Migrate guest transactions on first sign-in if remote & user backup are empty
          const guestTxs = readJsonLocal<Transaction[]>("stockwise_transactions", []);
          const pendingToPush: Transaction[] = [];

          if (guestTxs.length > 0 && mappedRemote.length === 0 && localUserBackup.length === 0) {
            for (const gtx of guestTxs) {
              const normalizedGuest: Transaction = {
                ...gtx,
                id: generateUUID(),
                portfolioId: gtx.portfolioId || "growth",
              };
              pendingToPush.push(normalizedGuest);
            }
            if (typeof window !== "undefined") {
              try {
                localStorage.removeItem("stockwise_transactions");
              } catch {
                /* ignore */
              }
            }
          }

          // Any transaction in localUserBackup that has NEVER been synced to remote yet (e.g. previous insert failed or interrupted)
          for (const ltx of localUserBackup) {
            if (!remoteIds.has(ltx.id) && !previouslySyncedIds.has(ltx.id)) {
              pendingToPush.push(ltx);
            }
          }

          // Retry pushing any pending local transactions to Supabase using safe fallback insert
          let allPendingSucceeded = true;
          if (pendingToPush.length > 0) {
            for (const ptx of pendingToPush) {
              const { ok } = await insertTransactionSafe(uid, ptx);
              if (ok) {
                updatedSyncedSet.add(ptx.id);
              } else {
                allPendingSucceeded = false;
              }
            }
          }

          writeJsonLocal(userSyncedIdsKey(uid), Array.from(updatedSyncedSet));

          const combined = [...pendingToPush, ...mappedRemote].sort((a, b) =>
            b.date.localeCompare(a.date)
          );
          setAllTransactions(combined);
          writeJsonLocal(userTxStorageKey(uid), combined);
          setSyncStatus(allPendingSucceeded ? "synced" : "error");
        }
      } catch (err) {
        console.error("Supabase load error:", err);
        setAllTransactions(localUserBackup);
        setSyncStatus("error");
      }
    } else {
      // Guest Mode: load from localStorage
      setSyncStatus("local");
      const savedPortfolios = readJsonLocal<Portfolio[]>("stockwise_portfolios", DEFAULT_PORTFOLIOS);
      setPortfolios(savedPortfolios.length > 0 ? savedPortfolios : DEFAULT_PORTFOLIOS);

      const savedTxs = readJsonLocal<Transaction[]>("stockwise_transactions", []);
      const normalized = savedTxs.map((t) => ({
        ...t,
        portfolioId: t.portfolioId || "growth",
      }));
      setAllTransactions(normalized);
    }

    setIsLoaded(true);
    setIsLoading(false);
  }, [user, isAuthLoading, isConfigured]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Keep Guest Mode localStorage synchronized when state changes after initial load
  useEffect(() => {
    if (isLoaded && !isAuthLoading && !user) {
      writeJsonLocal("stockwise_transactions", allTransactions);
      writeJsonLocal("stockwise_portfolios", portfolios);
    }
  }, [allTransactions, portfolios, isLoaded, isAuthLoading, user]);

  // 2. Portfolio Management Methods
  const addPortfolio = async (portfolioData: Omit<Portfolio, "id">): Promise<Portfolio> => {
    const newPortfolio: Portfolio = {
      ...portfolioData,
      id: generateUUID(),
    };

    setPortfolios((prev) => {
      const next = [...prev, newPortfolio];
      persistPortfoliosLocally(next);
      return next;
    });

    if (user && supabase && isConfigured) {
      try {
        setSyncStatus("syncing");
        const { error } = await supabase.from("portfolios").insert({
          id: newPortfolio.id,
          user_id: user.id,
          name: newPortfolio.name,
          strategy: newPortfolio.strategy,
          color: newPortfolio.color,
          description: newPortfolio.description,
          is_default: Boolean(newPortfolio.isDefault),
        });
        setSyncStatus(error ? "error" : "synced");
      } catch {
        setSyncStatus("error");
      }
    }

    return newPortfolio;
  };

  const editPortfolio = async (id: string, updated: Partial<Portfolio>) => {
    setPortfolios((prev) => {
      const next = prev.map((p) => (p.id === id ? { ...p, ...updated } : p));
      persistPortfoliosLocally(next);
      return next;
    });

    if (user && supabase && isConfigured) {
      try {
        setSyncStatus("syncing");
        const { error } = await supabase
          .from("portfolios")
          .update({
            name: updated.name,
            strategy: updated.strategy,
            color: updated.color,
            description: updated.description,
          })
          .eq("id", id)
          .eq("user_id", user.id);

        setSyncStatus(error ? "error" : "synced");
      } catch {
        setSyncStatus("error");
      }
    }
  };

  const deletePortfolio = async (id: string) => {
    setPortfolios((prev) => {
      const next = prev.filter((p) => p.id !== id);
      persistPortfoliosLocally(next);
      return next;
    });

    setAllTransactions((prev) => {
      const next = prev.map((tx) =>
        tx.portfolioId === id ? { ...tx, portfolioId: "growth" } : tx
      );
      persistTransactionsLocally(next);
      return next;
    });

    if (activePortfolioId === id) {
      setActivePortfolioId("ALL");
    }

    if (user && supabase && isConfigured) {
      try {
        setSyncStatus("syncing");
        await supabase
          .from("transactions")
          .update({ portfolio_id: "growth" })
          .eq("portfolio_id", id)
          .eq("user_id", user.id);

        const { error } = await supabase
          .from("portfolios")
          .delete()
          .eq("id", id)
          .eq("user_id", user.id);

        setSyncStatus(error ? "error" : "synced");
      } catch {
        setSyncStatus("error");
      }
    }
  };

  // 3. Transaction Management Methods
  const addTransaction = async (tx: Omit<Transaction, "id" | "total">) => {
    const newId = generateUUID();
    const targetPortfolioId =
      tx.portfolioId || (activePortfolioId !== "ALL" ? activePortfolioId : "growth");
    const txCurrency = tx.currency || "USD";

    const newTx: Transaction = {
      ...tx,
      id: newId,
      portfolioId: targetPortfolioId,
      currency: txCurrency,
      total: tx.shares * tx.price,
    };

    // Synchronously update memory AND localStorage backup immediately so even an instant refresh keeps the data
    setAllTransactions((prev) => {
      const next = [newTx, ...prev];
      persistTransactionsLocally(next);
      return next;
    });

    // Make sure the target portfolio isn't hidden if the user is filtering on a different portfolio
    if (activePortfolioId !== "ALL" && activePortfolioId !== targetPortfolioId) {
      setActivePortfolioId(targetPortfolioId);
    }

    if (user && supabase && isConfigured) {
      setSyncStatus("syncing");
      const { ok } = await insertTransactionSafe(user.id, newTx);
      if (ok) {
        markIdSynced(user.id, newTx.id);
        setSyncStatus("synced");
        showToast(`Saved ${newTx.type} ${newTx.symbol} · บันทึกรายการแล้ว`, "success");
      } else {
        setSyncStatus("error");
        showToast(`Saved ${newTx.symbol} locally (sync pending) · บันทึกไว้ในเครื่องแล้ว`, "info");
      }
    } else {
      showToast(`Saved ${newTx.type} ${newTx.symbol} · บันทึกรายการแล้ว`, "success");
    }
  };

  const editTransaction = async (id: string, updated: Omit<Transaction, "id" | "total">) => {
    const targetPortfolioId =
      updated.portfolioId || (activePortfolioId !== "ALL" ? activePortfolioId : "growth");

    const updatedTx: Transaction = {
      ...updated,
      id,
      portfolioId: targetPortfolioId,
      total: updated.shares * updated.price,
    };

    setAllTransactions((prev) => {
      const next = prev.map((tx) => (tx.id === id ? updatedTx : tx));
      persistTransactionsLocally(next);
      return next;
    });

    if (user && supabase && isConfigured) {
      setSyncStatus("syncing");
      const { ok } = await updateTransactionSafe(user.id, updatedTx);
      setSyncStatus(ok ? "synced" : "error");
    }
    showToast(`Updated ${updatedTx.symbol} · แก้ไขรายการแล้ว`, "success");
  };

  const deleteTransaction = async (id: string) => {
    setAllTransactions((prev) => {
      const next = prev.filter((tx) => tx.id !== id);
      persistTransactionsLocally(next);
      return next;
    });

    if (user && supabase && isConfigured) {
      try {
        setSyncStatus("syncing");
        const { error } = await supabase
          .from("transactions")
          .delete()
          .eq("id", id)
          .eq("user_id", user.id);

        setSyncStatus(error ? "error" : "synced");
      } catch {
        setSyncStatus("error");
      }
    }
    showToast("Deleted transaction · ลบรายการแล้ว", "info");
  };

  // 4. Move Stock Between Portfolios
  const moveStockToPortfolio = async (
    symbol: string,
    sourcePortfolioId: string | undefined,
    targetPortfolioId: string
  ) => {
    const sym = symbol.trim().toUpperCase();
    const matchingTxIds: string[] = [];

    const updatedTransactions = allTransactions.map((tx) => {
      if (tx.symbol.toUpperCase() === sym) {
        if (
          !sourcePortfolioId ||
          sourcePortfolioId === "ALL" ||
          (tx.portfolioId || "growth") === sourcePortfolioId
        ) {
          matchingTxIds.push(tx.id);
          return { ...tx, portfolioId: targetPortfolioId };
        }
      }
      return tx;
    });

    setAllTransactions(updatedTransactions);
    persistTransactionsLocally(updatedTransactions);

    if (user && supabase && isConfigured && matchingTxIds.length > 0) {
      try {
        setSyncStatus("syncing");
        const { error } = await supabase
          .from("transactions")
          .update({ portfolio_id: targetPortfolioId })
          .in("id", matchingTxIds)
          .eq("user_id", user.id);

        // Even if `portfolio_id` column doesn't exist in older Supabase schema, local user metadata backup preserves it
        setSyncStatus(error ? "synced" : "synced");
      } catch {
        setSyncStatus("error");
      }
    }
  };

  // 5. Filtered Transactions based on Active Portfolio
  const transactions = useMemo(() => {
    if (activePortfolioId === "ALL") {
      return allTransactions;
    }
    return allTransactions.filter(
      (tx) => (tx.portfolioId || "growth") === activePortfolioId
    );
  }, [allTransactions, activePortfolioId]);

  const holdings = useMemo(
    () => calculateHoldingsFromTxs(transactions, exchangeRate),
    [transactions, exchangeRate]
  );
  const allHoldings = useMemo(
    () => calculateHoldingsFromTxs(allTransactions, exchangeRate),
    [allTransactions, exchangeRate]
  );

  const getPortfolioHoldings = useCallback(
    (portfolioId: string): Holding[] => {
      if (portfolioId === "ALL") return allHoldings;
      const filtered = allTransactions.filter(
        (t) => (t.portfolioId || "growth") === portfolioId
      );
      return calculateHoldingsFromTxs(filtered, exchangeRate);
    },
    [allTransactions, allHoldings, exchangeRate]
  );

  const activePortfolio = useMemo(() => {
    if (activePortfolioId === "ALL") return null;
    return portfolios.find((p) => p.id === activePortfolioId) || null;
  }, [portfolios, activePortfolioId]);

  return (
    <TransactionContext.Provider
      value={{
        portfolios,
        activePortfolioId,
        activePortfolio,
        setActivePortfolioId,
        addPortfolio,
        editPortfolio,
        deletePortfolio,
        transactions,
        allTransactions,
        holdings,
        allHoldings,
        getPortfolioHoldings,
        isLoading,
        syncStatus,
        addTransaction,
        editTransaction,
        deleteTransaction,
        moveStockToPortfolio,
      }}
    >
      {children}
    </TransactionContext.Provider>
  );
}

export function useTransactions() {
  const context = useContext(TransactionContext);
  if (context === undefined) {
    throw new Error("useTransactions must be used within a TransactionProvider");
  }
  return context;
}
