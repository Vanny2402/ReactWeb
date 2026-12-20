import { memo, useState, useMemo, useCallback } from "react";
import { CheckCircle2, Plus, TrendingUp, Trash2 } from "lucide-react";
import { FiLoader } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import {
  useQuery,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import saleApi from "../../api/saleApi";
import saleDraftApi from "../../api/saleDraftApi";
import { applyCustomerDebtChange } from "../../utils/customerCache";
import { formatKHR, khrFromUsd } from "../../utils/formatAmount";
import PageShell from "../../components/PageShell";
import TransactionDraftCard from "../../components/TransactionDraftCard";

const PAGE_SIZE = 15;

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.response?.data?.error ||
  error?.message ||
  fallback;

function SalesSummaryCard({ summary, isLoading, isError, onRetry }) {
  const totalAmount = Number(summary?.totalSales ?? 0);
  const purchaseCost = Number(summary?.totalPurchaseCost ?? 0);
  const estimatedIncome = Number((totalAmount - purchaseCost).toFixed(2));

  const formatUsd = (amount) =>
    isError ? "—" : isLoading ? "..." : `$${amount.toFixed(2)}`;

  const formatKhr = (amount) =>
    isError ? "—" : isLoading ? "..." : formatKHR(khrFromUsd(amount));

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-1 shadow-2xs">
      <div className="mb-1 flex items-center gap-2">
        <span className="flex h-4 w-5 items-center justify-center rounded-md border border-amber-200 bg-amber-50 text-amber-600">
          <TrendingUp size={11} />
        </span>
        <div>
          <h4 className="text-sm font-bold text-slate-900">សង្ខេបការលក់</h4>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-indigo-100 bg-indigo-50/60 px-2 py-1.5">
          <p className="text-[11px] font-semibold text-slate-600">
            សរុបការលក់ : {formatKhr(totalAmount)}
          </p>
          <p className="mt-0.5 text-sm font-extrabold text-indigo-700 tabular-nums">
            {formatUsd(totalAmount)}
          </p>
        </div>
        <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 px-3 py-2">
          <p className="text-[13px] font-semibold text-slate-600">
            ចំណេញ : {formatKhr(estimatedIncome)}
          </p>
          <p className="mt-0.5 text-sm font-extrabold text-emerald-700 tabular-nums">
            {formatUsd(estimatedIncome)}
          </p>
        </div>
      </div>

      {isError && (
        <div className="mt-2 flex items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <span>មិនអាចផ្ទុកសង្ខេបការលក់បានទេ។</span>
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 font-semibold underline"
          >
            ព្យាយាមម្តងទៀត
          </button>
        </div>
      )}
    </section>
  );
}

const SaleRowCard = memo(function SaleRowCard({ sale, onOpen, onDelete, isDeleting }) {
  return (
    <div
      onClick={() => onOpen(sale.id)}
      className="flex cursor-pointer items-start justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-indigo-200 hover:bg-slate-50/50 hover:shadow-xs"
    >
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-slate-900">
          {sale.customerName}

          {sale.convertedFromDraft && (
            <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              <CheckCircle2 size={12} />
            </span>
          )}
        </p>

        <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
          {sale.createdAt ? new Date(sale.createdAt).toLocaleString() : "No Date"}
        </p>

        {sale.itemNames?.length > 0 ? (
          <ul className="mt-1.5 space-y-0.5 text-xs text-slate-600">
            {sale.itemNames.map((itemName, idx) => (
              <li key={`${sale.id}-${idx}`} className="truncate">
                - {itemName}
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 text-xs italic text-slate-400">No items</p>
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
            onDelete(sale);
          }}
          className="mt-2 rounded-full p-2 text-red-500 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Trash2 size={18} />
        </button>
      </div>
    </div>
  );
});

const PendingSaleDraftCard = memo(function PendingSaleDraftCard({
  draft,
  onConvert,
  onDelete,
  isConverting,
  isDeleting,
}) {
  return (
    <article className="rounded-2xl border border-amber-200 bg-white p-4 shadow-2xs">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-slate-900">
            {draft.customerName}
          </h2>
          <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
            {draft.createdAt ? new Date(draft.createdAt).toLocaleString() : "No Date"}
          </p>
        </div>
        <p className="shrink-0 text-sm font-bold text-indigo-600 tabular-nums sm:text-base">
          ${Number(draft.totalPrice || 0).toFixed(2)}
        </p>
      </header>

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
          រង់ចាំបម្លែង
        </span>
        <span className="text-xs text-slate-500">
          {draft.items?.length ?? 0} មុខទំនិញ
        </span>
      </div>

      {draft.items?.length > 0 && (
        <ul className="mt-3 space-y-1 border-t border-slate-100 pt-2 text-xs text-slate-600">
          {draft.items.map((item, index) => (
            <li
              key={`${draft.id}-${item.productId}-${index}`}
              className="flex justify-between gap-3"
            >
              <span className="min-w-0 truncate">
                {item.productName} · {Number(item.qty)} × ${Number(item.price).toFixed(2)}
              </span>
              <span className="shrink-0 font-medium tabular-nums">
                ${Number(item.lineTotal || 0).toFixed(2)}
              </span>
            </li>
          ))}
        </ul>
      )}

      {draft.remark && (
        <p className="mt-2 text-xs text-slate-500">ចំណាំ: {draft.remark}</p>
      )}

      <footer className="mt-3 flex gap-2 border-t border-slate-100 pt-3">
        <button
          type="button"
          disabled={isConverting || isDeleting}
          onClick={() => onConvert(draft.id)}
          className="min-h-10 flex-1 rounded-xl bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isConverting ? "កំពុងបម្លែង..." : "បម្លែងជាការលក់"}
        </button>
        <button
          type="button"
          disabled={isConverting || isDeleting}
          aria-label={`លុបការលក់ព្រាង #${draft.id}`}
          onClick={() => onDelete(draft.id)}
          className="flex min-h-10 w-11 items-center justify-center rounded-xl border border-red-200 text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isDeleting ? <FiLoader className="animate-spin" /> : <Trash2 size={18} />}
        </button>
      </footer>
    </article>
  );
});

export default function SaleList() {
  /* ================= STATE ================= */
  const defaultDate = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [activeTab, setActiveTab] = useState("all");
  const [startDate, setStartDate] = useState(defaultDate);
  const [endDate, setEndDate] = useState(defaultDate);
  const convertedFromDraft =
    activeTab === "normal" ? false : activeTab === "converted" ? true : undefined;

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  /* ================= SALES QUERY ================= */
  const {
    data,
    error: salesError,
    isLoading,
    isError,
    isFetching,
    refetch: refetchSales,
  } = useQuery({
    queryKey: ["sales", startDate, endDate, activeTab, page],
    queryFn: async () => {
      const res = await saleApi.getSalesListByDate({
        startDate,
        endDate,
        page,
        size: PAGE_SIZE,
        convertedFromDraft,
      });
      return res.data;
    },
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[1] === startDate &&
      previousQuery?.queryKey[2] === endDate
        ? previousData
        : undefined,
    enabled: activeTab !== "pending",
  });

  const summaryQuery = useQuery({
    queryKey: ["sales-summary", startDate, endDate],
    queryFn: async () => {
      const res = await saleApi.getSalesByDateSummary({ startDate, endDate });
      return res.data;
    },
    staleTime: 30_000,
  });

  const pendingDraftsQuery = useQuery({
    queryKey: ["sale-drafts", "pending-list"],
    queryFn: () => saleDraftApi.getAllPendingSaleDrafts(),
  });

  /* ================= DERIVED ================= */
  const sales = useMemo(() => data?.content ?? [], [data]);
  const hasCachedSales = Boolean(data);

  const totalPages = data?.totalPages ?? 0;
  const pendingDraftsInDateRange = useMemo(
    () =>
      (pendingDraftsQuery.data ?? []).filter((draft) => {
        const date = String(draft.createdAt ?? "").slice(0, 10);
        return date >= startDate && date <= endDate;
      }),
    [pendingDraftsQuery.data, startDate, endDate]
  );
  const pendingDrafts = useMemo(() => {
    const trimmed = search.trim().toLowerCase();
    return pendingDraftsInDateRange.filter(
      (draft) =>
        !trimmed ||
        String(draft.id).includes(trimmed) ||
        draft.customerName?.toLowerCase().includes(trimmed)
    );
  }, [pendingDraftsInDateRange, search]);

  const filteredSales = useMemo(() => {
    const trimmed = search.trim().toLowerCase();
    if (!trimmed) return sales;

    return sales.filter(
      (s) =>
        String(s.id).includes(trimmed) ||
        s.customerName?.toLowerCase().includes(trimmed)
    );
  }, [sales, search]);

  /* ================= DELETE & MUTATIONS ================= */
  const deleteMutation = useMutation({
    mutationFn: (sale) => saleApi.removeSale(sale.id),
    onSuccess: (_response, deletedSale) => {
      if (deletedSale.customerId != null) {
        const customerId = String(deletedSale.customerId);
        const deletedSaleId = String(deletedSale.id);
        const debtChange =
          Number(deletedSale.totalPrice || 0) -
          Number(deletedSale.paidAmount || 0);

        const reduceCustomerDebt = (customer) =>
          customer?.totalDebt != null
            ? {
                ...customer,
                totalDebt: Number(customer.totalDebt || 0) - debtChange,
              }
            : customer;

        queryClient.setQueryData(["customer", customerId], reduceCustomerDebt);
        queryClient.setQueryData(["customers"], (customers) =>
          Array.isArray(customers)
            ? customers.map((customer) =>
                String(customer.id) === customerId
                  ? reduceCustomerDebt(customer)
                  : customer
              )
            : customers
        );
        queryClient.setQueryData(["customer-sales", customerId], (history) => {
          if (!history?.pages) return history;
          return {
            ...history,
            pages: history.pages.map((page) => ({
              ...page,
              content: Array.isArray(page.content)
                ? page.content.filter(
                    (sale) => String(sale.id) !== deletedSaleId
                  )
                : page.content,
              totalElements: Math.max(
                0,
                Number(page.totalElements || 0) - 1
              ),
            })),
          };
        });

        queryClient.invalidateQueries({
          queryKey: ["customer", customerId],
          refetchType: "none",
        });
        queryClient.invalidateQueries({
          queryKey: ["customer-sales", customerId],
          refetchType: "none",
        });
      }

      queryClient.invalidateQueries({
        queryKey: ["products"],
        refetchType: "none",
      });
      queryClient.invalidateQueries({
        queryKey: ["product-sales-history"],
        refetchType: "none",
      });
      queryClient.invalidateQueries({
        queryKey: ["product-history-summary"],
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

  const refreshSaleDraftData = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ["sale-drafts"] }),
      queryClient.invalidateQueries({
        queryKey: ["sale-draft-pending-purchase"],
        refetchType: "none",
      }),
    ]);

  const convertDraftMutation = useMutation({
    mutationFn: saleDraftApi.convertSaleDraft,
    onSuccess: (convertedDraft) => {
      void refreshSaleDraftData();

      if (convertedDraft.customerId != null) {
        applyCustomerDebtChange(
          queryClient,
          convertedDraft.customerId,
          convertedDraft.totalPrice
        );
      }

      queryClient.invalidateQueries({ queryKey: ["products"], refetchType: "none" });
      queryClient.invalidateQueries({
        queryKey: ["product-sales-history"],
        refetchType: "none",
      });
      queryClient.invalidateQueries({
        queryKey: ["product-purchase-history"],
        refetchType: "none",
      });
      queryClient.invalidateQueries({
        queryKey: ["product-history-summary"],
        refetchType: "none",
      });
      queryClient.invalidateQueries({ queryKey: ["sales"], refetchType: "none" });
      queryClient.invalidateQueries({
        queryKey: ["sales-summary"],
        refetchType: "none",
      });

      if (convertedDraft.saleId == null) {
        console.error("Converted sale draft did not include its sale ID.");
        window.alert("ការលក់ត្រូវបានបម្លែង ប៉ុន្តែមិនអាចបើកវិក្កយបត្របានទេ");
        return;
      }

      const customerId = String(convertedDraft.customerId);
      const customer =
        queryClient.getQueryData(["customer", customerId]) ||
        queryClient
          .getQueryData(["customers"])
          ?.find((item) => String(item.id) === customerId);
      navigate(`/sales/SaleDetails/${convertedDraft.saleId}`, {
        state: {
          customer: customer || {
            id: convertedDraft.customerId,
            name: convertedDraft.customerName,
          },
        },
      });
    },
  });

  const deleteDraftMutation = useMutation({
    mutationFn: (id) => saleDraftApi.deleteSaleDraft(id),
    onSuccess: refreshSaleDraftData,
  });

  /* ================= HANDLERS ================= */
  const openSale = useCallback(
    (id) => {
      navigate(`/sales/SaleDetails/${id}`);
    },
    [navigate]
  );

  const deleteSale = useCallback(
    (sale) => {
      const confirmed = window.confirm(
        "តើអ្នកពិតជាចង់លុបការលក់នេះមែនទេ?"
      );

      if (confirmed) {
        deleteMutation.mutate(sale);
      }
    },
    [deleteMutation]
  );

  const deleteDraft = useCallback(
    (id) => {
      if (window.confirm("តើអ្នកពិតជាចង់លុបការលក់ព្រាងនេះមែនទេ?")) {
        deleteDraftMutation.mutate(id);
      }
    },
    [deleteDraftMutation]
  );

  /* ================= INITIAL FULL LOADING / ERROR ================= */
  if (isLoading && !hasCachedSales && activeTab !== "pending") {
    return (
      <div className="flex h-screen items-center justify-center text-slate-600">
        <FiLoader className="mr-2 animate-spin text-indigo-600" size={28} />
        <span className="text-sm font-medium">កំពុងផ្ទុក...</span>
      </div>
    );
  }

  if (isError && !hasCachedSales && activeTab !== "pending") {
    return (
      <div className="mt-10 flex flex-col items-center gap-3 px-4 text-center">
        <p className="text-sm font-medium text-red-500">
          {getErrorMessage(salesError, "មានបញ្ហាក្នុងការទាញទិន្នន័យ!")}
        </p>
        <button
          type="button"
          onClick={() => refetchSales()}
          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          ព្យាយាមម្តងទៀត
        </button>
      </div>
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

      {isFetching && activeTab !== "pending" && (
        <div
          role="status"
          className="flex items-center justify-end gap-1 px-4 pt-2 text-xs text-slate-500"
        >
          <FiLoader className="animate-spin" size={14} />
          កំពុងធ្វើបច្ចុប្បន្នភាព...
        </div>
      )}

      {/* Date Filter */}
      <div className="flex items-center gap-3 border-b border-slate-200/80 px-2 pt-1 pb-1">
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
        {/* Search */}
        <div className="flex items-center gap-2">
          <input
            className="h-8 flex-1 rounded-xl border border-slate-200 bg-white px-3 py-1 text-sm text-slate-800 shadow-2xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            placeholder="ស្វែងរក..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Sticky Sales Summary + Tabs: scrolls normally, freezes cleanly below navbar */}
        <div className="sticky top-14 z-30 -mx-4 space-y-2 border-b border-slate-200 bg-white/95 px-4 pb-2 pt-2 shadow-sm backdrop-blur-xs">
          {/* Sales Summary */}
          <SalesSummaryCard
            summary={summaryQuery.data}
            isLoading={summaryQuery.isLoading}
            isError={summaryQuery.isError}
            onRetry={() => summaryQuery.refetch()}
          />

          {/* Sales Tabs */}
          <div
            role="tablist"
            aria-label="ប្រភេទបញ្ជីការលក់"
            className="-mx-4 overflow-x-auto overscroll-x-contain px-4"
          >
            <div className="flex min-w-max border-b border-slate-200">
              {[
                {
                  id: "all",
                  label: "ទាំងអស់",
                  count: summaryQuery.data?.totalSalesCount,
                },
                {
                  id: "normal",
                  label: "លក់ធម្មតា",
                  count: summaryQuery.data?.normalSalesCount,
                },
                {
                  id: "converted",
                  label: "បានបម្លែង",
                  count: summaryQuery.data?.convertedSalesCount,
                },
                {
                  id: "pending",
                  label: "រង់ចាំបម្លែង",
                  count: pendingDraftsInDateRange.length,
                  isPendingCount: true,
                },
              ].map((tab) => {
                const isActive = activeTab === tab.id;

                const isCountLoading = tab.isPendingCount
                  ? pendingDraftsQuery.isLoading
                  : summaryQuery.isLoading;

                const isCountError = tab.isPendingCount
                  ? pendingDraftsQuery.isError
                  : summaryQuery.isError;

                const count = isCountLoading
                  ? "…"
                  : isCountError
                  ? "—"
                  : tab.count ?? 0;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => {
                      setActiveTab(tab.id);
                      setPage(0);
                    }}
                    className={`relative flex shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-2.5 text-xs font-semibold transition ${
                      isActive
                        ? "text-indigo-700"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <span>{tab.label}</span>

                    <span
                      className={`text-[10px] tabular-nums ${
                        isActive ? "text-indigo-600" : "text-slate-400"
                      }`}
                    >
                      {count}
                    </span>

                    {isActive && (
                      <span className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-indigo-600" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {deleteMutation.isError && (
          <p
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            {getErrorMessage(
              deleteMutation.error,
              "មិនអាចលុបការលក់បានទេ។ សូមព្យាយាមម្តងទៀត។"
            )}
          </p>
        )}

        {activeTab === "pending" &&
          (convertDraftMutation.isError || deleteDraftMutation.isError) && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
            >
              {getErrorMessage(
                convertDraftMutation.error || deleteDraftMutation.error,
                "មិនអាចធ្វើសកម្មភាពលើការលក់ព្រាងបានទេ។ សូមព្យាយាមម្តងទៀត។"
              )}
            </p>
          )}

        {activeTab !== "pending" ? (
          isError ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              <p>{getErrorMessage(salesError, "មានបញ្ហាក្នុងការទាញទិន្នន័យ!")}</p>
              <button
                type="button"
                onClick={() => refetchSales()}
                className="mt-2 font-semibold underline"
              >
                ព្យាយាមម្តងទៀត
              </button>
            </div>
          ) : isLoading && !hasCachedSales ? (
            <div role="status" className="flex justify-center py-8 text-slate-600">
              <FiLoader className="mr-2 animate-spin text-indigo-600" size={22} />
              កំពុងផ្ទុកការលក់...
            </div>
          ) : filteredSales.length === 0 ? (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500 shadow-2xs">
              មិនមានទិន្នន័យការលក់ទេ
            </div>
          ) : (
            <div
              className={`space-y-2 transition-opacity ${
                isFetching ? "opacity-60" : "opacity-100"
              }`}
            >
              {filteredSales.map((s) => (
                <SaleRowCard
                  key={s.id}
                  sale={s}
                  onOpen={openSale}
                  onDelete={deleteSale}
                  isDeleting={
                    deleteMutation.isPending &&
                    deleteMutation.variables?.id === s.id
                  }
                />
              ))}
            </div>
          )
        ) : pendingDraftsQuery.isLoading ? (
          <div role="status" className="flex justify-center py-8 text-slate-600">
            <FiLoader className="mr-2 animate-spin text-indigo-600" size={22} />
            កំពុងផ្ទុកការលក់ដែលរង់ចាំបម្លែង...
          </div>
        ) : pendingDraftsQuery.isError ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>
              {getErrorMessage(
                pendingDraftsQuery.error,
                "មិនអាចផ្ទុកការលក់ដែលរង់ចាំបម្លែងបានទេ។"
              )}
            </p>
            <button
              type="button"
              onClick={() => pendingDraftsQuery.refetch()}
              className="mt-2 font-semibold underline"
            >
              ព្យាយាមម្តងទៀត
            </button>
          </div>
        ) : pendingDrafts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-sm text-slate-500 shadow-2xs">
            មិនមានការលក់ព្រាងដែលរង់ចាំបម្លែងទេ
          </div>
        ) : (
          pendingDrafts.map((draft) => (
            <PendingSaleDraftCard
              key={draft.id}
              draft={draft}
              onConvert={(id) => convertDraftMutation.mutate(id)}
              onDelete={deleteDraft}
              isConverting={convertDraftMutation.isPending}
              isDeleting={deleteDraftMutation.isPending}
            />
          ))
        )}
      </div>

      {/* Pagination */}
      {activeTab !== "pending" && totalPages > 1 && (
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