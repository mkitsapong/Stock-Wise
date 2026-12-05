"use client";

import { useMemo, useState } from "react";
import { useTransactions } from "@/context/TransactionContext";
import type { Transaction } from "@/context/TransactionContext";
import { useCurrency } from "@/context/CurrencyContext";
import { formatNumber, cn } from "@/lib/utils";
import CompanyLogo from "@/components/common/CompanyLogo";
import AddTransactionModal from "./AddTransactionModal";

type TypeFilter = "ALL" | "BUY" | "SELL";

export default function TransactionTable() {
  const { transactions, deleteTransaction, portfolios, activePortfolioId } = useTransactions();
  const { formatCurrency, exchangeRate } = useCurrency();
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");

  const filteredTransactions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== "ALL" && tx.type !== typeFilter) return false;
      if (q) {
        return (
          tx.symbol.toLowerCase().includes(q) ||
          (tx.name && tx.name.toLowerCase().includes(q)) ||
          tx.date.includes(q)
        );
      }
      return true;
    });
  }, [transactions, search, typeFilter]);

  // Group transactions by date
  const dateGroups = useMemo(() => {
    const grouped = filteredTransactions.reduce<Record<string, Transaction[]>>((acc, tx) => {
      if (!acc[tx.date]) acc[tx.date] = [];
      acc[tx.date].push(tx);
      return acc;
    }, {});
    return Object.entries(grouped).sort(
      ([a], [b]) => new Date(b).getTime() - new Date(a).getTime()
    );
  }, [filteredTransactions]);

  const getPortfolioInfo = (portfolioId?: string) => {
    const p = portfolios.find((item) => item.id === (portfolioId || "growth"));
    return p || { name: "Growth", color: "#10b981" };
  };

  return (
    <>
      <div className="glass-card overflow-hidden animate-fade-in-up opacity-0 stagger-2">
        {/* Search & Type Filter Bar */}
        {transactions.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-3.5 border-b border-border/60 bg-muted-bg/20">
            <div className="relative w-full sm:w-64">
              <svg
                className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-muted pointer-events-none"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ticker or date..."
                className="w-full rounded-xl border border-border bg-card-bg py-1.5 pl-8 pr-7 text-xs text-foreground focus:border-accent focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-muted hover:text-foreground cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 p-1 rounded-xl bg-muted-bg/70 border border-border/60 self-start sm:self-auto">
              {(["ALL", "BUY", "SELL"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTypeFilter(t)}
                  className={cn(
                    "px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer",
                    typeFilter === t
                      ? "bg-accent text-white shadow-xs"
                      : "text-muted hover:text-foreground"
                  )}
                >
                  {t === "ALL" ? `All (${transactions.length})` : t}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border/80 bg-muted-bg/30">
                <th className="px-5 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-muted">
                  Date
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-muted">
                  Type
                </th>
                <th className="px-5 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-muted">
                  Asset
                </th>
                {activePortfolioId === "ALL" && (
                  <th className="px-5 py-3.5 text-left text-xs font-bold uppercase tracking-wider text-muted">
                    Portfolio
                  </th>
                )}
                <th className="px-5 py-3.5 text-right text-xs font-bold uppercase tracking-wider text-muted">
                  Shares
                </th>
                <th className="px-5 py-3.5 text-right text-xs font-bold uppercase tracking-wider text-muted">
                  Price
                </th>
                <th className="px-5 py-3.5 text-right text-xs font-bold uppercase tracking-wider text-muted">
                  Total
                </th>
                <th className="px-5 py-3.5 text-right text-xs font-bold uppercase tracking-wider text-muted w-36">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {dateGroups.map(([date, txs]) =>
                txs.map((tx, idx) => {
                  const portInfo = getPortfolioInfo(tx.portfolioId);
                  const priceUSD =
                    tx.priceUSD ?? (tx.currency === "THB" ? tx.price / exchangeRate : tx.price);
                  const totalUSD = tx.shares * priceUSD;
                  const isConfirming = confirmDeleteId === tx.id;

                  return (
                    <tr key={tx.id} className="table-row-hover group">
                      <td className="px-5 py-4 text-sm text-muted font-medium">
                        {idx === 0
                          ? new Date(
                              date + (date.includes("T") ? "" : "T00:00:00")
                            ).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })
                          : ""}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={cn(
                            "text-xs font-bold uppercase px-2.5 py-1 rounded-md border font-mono",
                            tx.type === "BUY"
                              ? "bg-profit/10 text-profit border-profit/20"
                              : "bg-loss/10 text-loss border-loss/20"
                          )}
                        >
                          {tx.type}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <CompanyLogo symbol={tx.symbol} name={tx.name} size="sm" />
                          <div>
                            <span className="text-sm font-bold font-mono text-foreground block">
                              {tx.symbol}
                            </span>
                            {tx.name && tx.name !== tx.symbol && (
                              <span className="text-xs text-muted truncate max-w-[150px] block">
                                {tx.name}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      {activePortfolioId === "ALL" && (
                        <td className="px-5 py-4">
                          <span
                            style={{
                              backgroundColor: `${portInfo.color}15`,
                              borderColor: `${portInfo.color}35`,
                              color: portInfo.color,
                            }}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold font-mono border"
                          >
                            <span
                              style={{ backgroundColor: portInfo.color }}
                              className="w-1.5 h-1.5 rounded-full"
                            />
                            <span>{portInfo.name}</span>
                          </span>
                        </td>
                      )}

                      <td className="px-5 py-4 text-right font-mono text-sm text-foreground tabular-nums">
                        {formatNumber(tx.shares)}
                      </td>
                      <td className="px-5 py-4 text-right font-mono text-sm text-muted tabular-nums">
                        {formatCurrency(priceUSD)}
                      </td>
                      <td className="px-5 py-4 text-right font-mono text-sm font-semibold text-foreground tabular-nums">
                        {formatCurrency(totalUSD)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        {isConfirming ? (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                deleteTransaction(tx.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-loss text-white text-xs font-semibold hover:bg-loss/90 transition-colors cursor-pointer"
                            >
                              Delete
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 rounded-lg bg-muted-bg text-muted hover:text-foreground text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingTransaction(tx)}
                              className="p-1.5 rounded-lg text-muted hover:text-accent hover:bg-accent/10 transition-colors cursor-pointer"
                              title="Edit Transaction · แก้ไขรายการ"
                            >
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
                                <path d="m15 5 4 4" />
                              </svg>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(tx.id)}
                              className="p-1.5 rounded-lg text-muted hover:text-loss hover:bg-loss/10 transition-colors cursor-pointer"
                              title="Delete Transaction · ลบรายการ"
                            >
                              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M3 6h18" />
                                <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                                <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                              </svg>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>

          {transactions.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-muted text-sm">
                No transactions found in this portfolio. Click &quot;Add Transaction&quot; above to start logging.
              </p>
            </div>
          ) : filteredTransactions.length === 0 ? (
            <div className="text-center py-10">
              <p className="text-muted text-sm">
                No matching transactions for &ldquo;{search}&rdquo;
              </p>
            </div>
          ) : null}
        </div>
      </div>

      {/* Edit Modal */}
      <AddTransactionModal
        isOpen={Boolean(editingTransaction)}
        onClose={() => setEditingTransaction(null)}
        initialTransaction={editingTransaction}
      />
    </>
  );
}
