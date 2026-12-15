import { memo, useState, useMemo, useCallback } from "react";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import { FiLoader } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import {
  keepPreviousData,
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import saleApi from "../../api/saleApi";
import PageShell from "../../components/PageShell";
import TransactionDraftCard from "../../components/TransactionDraftCard";

const PAGE_SIZE = 15;

const SaleRowCard = memo(function SaleRowCard({ sale, onOpen, onDelete, isDeleting }) {
  return (
    <div
      onClick={() => onOpen(sale.id)}
      className="flex cursor-pointer items-start justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-indigo-200 hover:bg-slate-50/50 hover:shadow-xs"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">
          #{sale.id} / {sale.customerName}
        </p>
        {sale.convertedFromDraft && (
          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
            <CheckCircle2 size={12} /> បម្លែងពីការលក់ព្រាង
          </span>
        )}

        <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
          {sale.createdAt
            ? new Date(sale.createdAt).toLocaleString()
            : "No Date"}
        </p>

        {sale.itemNames?.length > 0 ? (
          <ul className="mt-1.5 space-y-0.5 text-xs text-slate-600">
            {sale.itemNames.map((itemName, idx) => (
              <li key={`${sale.id}-${idx}`} className="truncate">
                • {itemName}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-xs italic text-slate-400">
            No items
          </p>
        )}
      </div>

      <div className="shrink-0 text-right">
        <p className="text-sm font-bold text-indigo-600 tabular-nums sm:text-base">
          ${Number(sale.totalPrice || 0).toFixed(2)}
        </p>

        <button
          type="button"
          disabled={isDeleting}
          aria-label={`លុបការលក់ #${sale.id}`}
          onClick={(e) => {
            e.stopPropagation();
            onDelete(sale.id);
          }}
          className="mt-2 rounded-full p-2 text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Trash2 size={18} />
        </button>
      </div>
    </div>
  );
});

export default function SaleList() {
  /* ================= STATE ================= */
  const defaultDate = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [startDate, setStartDate] = useState(defaultDate);
  const [endDate, setEndDate] = useState(defaultDate);

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  /* ================= SALES QUERY ================= */
  const {
    data,
    isLoading,
    isError,
    isFetching,
  } = useQuery({
    queryKey: ["sales", startDate, endDate, page],
    queryFn: async () => {
      const res = await saleApi.getSalesListByDate({
        startDate,
        endDate,
        page,
        size: PAGE_SIZE,
      });

      return res.data;
    },
    placeholderData: keepPreviousData,
  });

  /* ================= SUMMARY QUERY ================= */
  const {
    data: summary,
    isFetching: summaryFetching,
    isError: summaryError,
  } = useQuery({
    queryKey: ["sales-summary", startDate, endDate],
    queryFn: async () => {
      const res = await saleApi.getSalesByDateSummary({
        startDate,
        endDate,
      });

      return res.data;
    },
    staleTime: 30_000,
  });

  /* ================= DERIVED ================= */
  const sales = useMemo(() => data?.content ?? [], [data]);

  const totalPages = data?.totalPages ?? 0;

  const filteredSales = useMemo(() => {
    const trimmed = search.trim().toLowerCase();
    if (!trimmed) return sales;

    return sales.filter(
      (s) =>
        String(s.id).includes(trimmed) ||
        s.customerName?.toLowerCase().includes(trimmed)
    );
  }, [sales, search]);

  /* ================= SUMMARY CALCULATION ================= */
  const totalSalesAll = Number(summary?.totalSales ?? 0);

  const totalPurchaseCostAll = Number(
    summary?.totalPurchaseCost ?? 0
  );

  // ចំណេញ = ការលក់សរុប - ថ្លៃដើមសរុប
  const profitAll = totalSalesAll - totalPurchaseCostAll;

  /* ================= DELETE ================= */
  const deleteMutation = useMutation({
    mutationFn: saleApi.removeSale,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["products"],
      });
      queryClient.invalidateQueries({
        queryKey: ["product-sales-history"],
        refetchType: "none",
      });

      queryClient.invalidateQueries({
        queryKey: ["customers"],
        refetchType: "none",
      });

      queryClient.invalidateQueries({
        queryKey: ["sales"],
      });

      queryClient.invalidateQueries({
        queryKey: ["sales-summary"],
      });
    },
  });

  /* ================= HANDLERS ================= */
  const openSale = useCallback(
    (id) => {
      navigate(`/sales/SaleDetails/${id}`);
    },
    [navigate]
  );

  const deleteSale = useCallback(
    (id) => {
      const confirmed = window.confirm(
        "តើអ្នកពិតជាចង់លុបការលក់នេះមែនទេ?"
      );

      if (confirmed) {
        deleteMutation.mutate(id);
      }
    },
    [deleteMutation]
  );

  /* ================= LOADING ================= */
  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center text-slate-600">
        <FiLoader className="mr-2 animate-spin text-indigo-600" size={28} />
        <span className="text-sm font-medium">កំពុងផ្ទុក...</span>
      </div>
    );
  }

  /* ================= ERROR ================= */
  if (isError) {
    return (
      <p className="mt-10 text-center text-sm font-medium text-red-500">
        មានបញ្ហាក្នុងការទាញទិន្នន័យ!
      </p>
    );
  }

  /* ================= UI ================= */
  return (
    <PageShell>
      <TransactionDraftCard
        storageKey="myinvoice.sale-draft"
        title="សេចក្តីព្រាងការលក់"
        to="/sales/ProductSale"
      />

      {isFetching && !isLoading && (
        <div
          role="status"
          className="flex items-center justify-end gap-1 px-4 pt-2 text-xs text-slate-500"
        >
          <FiLoader className="animate-spin" size={14} />
          កំពុងធ្វើបច្ចុប្បន្នភាព...
        </div>
      )}

      {/* Date Filter */}
      <div className="flex items-center gap-3 border-b border-slate-200/80 px-4 pt-4 pb-3">
        <input
          type="date"
          value={startDate}
          onChange={(e) => {
            setStartDate(e.target.value);
            setPage(0);
          }}
          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm text-slate-700 shadow-2xs tabular-nums focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
        />

        <span className="text-sm font-medium text-slate-400">→</span>

        <input
          type="date"
          value={endDate}
          onChange={(e) => {
            setEndDate(e.target.value);
            setPage(0);
          }}
          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-sm text-slate-700 shadow-2xs tabular-nums focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
        />
      </div>

      <div className="mt-2 space-y-2 px-4 pb-28">
        {/* Search + Summary */}
        <div className="flex items-center gap-2">
          <input
            className="h-8 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1 text-sm text-slate-800 shadow-2xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            placeholder="ស្វែងរក..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className="max-w-[13rem] rounded-2xl bg-indigo-600 px-3 py-2 text-left text-xs font-bold leading-snug text-white shadow-xs tabular-nums">
            <p className="font-bold">
              ការលក់{" "}
              {summaryError
                ? "មិនអាចគណនា"
                : summaryFetching
                ? "..."
                : `$${totalSalesAll.toFixed(2)}`}
            </p>

            <p className="mt-2 font-bold">
              ចំណេញ{" "}
              {summaryError
                ? "—"
                : summaryFetching
                ? "..."
                : `$${profitAll.toFixed(2)}`}
            </p>
          </div>
        </div>

        {/* Sale List */}
        {filteredSales.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500 shadow-2xs">
            មិនមានទិន្នន័យការលក់ទេ
          </div>
        ) : (
          filteredSales.map((s) => (
            <SaleRowCard
              key={s.id}
              sale={s}
              onOpen={openSale}
              onDelete={deleteSale}
              isDeleting={deleteMutation.isPending}
            />
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="fixed right-0 bottom-14 left-0 flex justify-center gap-2 border-t border-slate-200/80 bg-white/95 py-3 backdrop-blur-xs">
          {Array.from({ length: totalPages }).map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setPage(i)}
              className={`h-9 w-9 rounded-full border text-sm font-medium tabular-nums transition ${
                page === i
                  ? "border-indigo-600 bg-indigo-600 text-white shadow-2xs"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-indigo-50"
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Floating Add Button */}
      <button
        type="button"
        aria-label="បន្ថែមការលក់"
        onClick={() => navigate("/sales/ProductSale")}
        className="fixed right-16 bottom-28 rounded-full bg-indigo-600 p-3 text-white shadow-lg transition hover:bg-indigo-700 active:scale-95"
      >
        <Plus size={28} />
      </button>
    </PageShell>
  );
}