import { useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import {
  FiArrowLeft,
  FiBox,
  FiLoader,
  FiPackage,
  FiRefreshCw,
  FiShoppingCart,
  FiTrendingUp,
} from "react-icons/fi";
import {
  getProductById,
  getProductHistorySummary,
  getProductPurchaseHistory,
} from "../../api/productApi";
import { getProductSalesHistory } from "../../api/saleApi";
import { format2Digit, formatDateAMPM } from "../../utils/formatAmount";

const PAGE_SIZE = 20;
const FILTERS = [
  { id: "all", label: "ទាំងអស់" },
  { id: "sale", label: "ចំនួនវិក្កយបត្រ" },
  { id: "purchase", label: "ទិញចូល" },
];

const quantityText = (value) =>
  Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 4 });

const moneyText = (value) => `$${format2Digit(value)}`;

const signedMoneyText = (value) => {
  const amount = Number(value || 0);
  const sign = amount > 0 ? "+" : amount < 0 ? "-" : "";
  return `${sign}$${format2Digit(Math.abs(amount))}`;
};

const dateText = (value) =>
  formatDateAMPM(value).trim().replace(/(\d{4}):/, "$1 · ");

function ProductSummary({ summary, isLoading, isError, onRetry }) {
  const metrics = [
    { label: "ចំនួនលក់សរុប ", value: `${quantityText(summary?.totalSoldQuantity)}`},
    { label: "ទឹកប្រាក់លក់ ", value: moneyText(summary?.totalSalesAmount) },
    {
      label: "ថ្លៃទិញមធ្យម",
      value: summary?.averagePurchasePrice == null
        ? "—"
        : moneyText(summary.averagePurchasePrice),
    },
    {
      label: "ថ្លៃលក់មធ្យម",
      value: summary?.averageSalePrice == null
        ? "—"
        : moneyText(summary.averageSalePrice),
    },
    {
      label: "ចំណេញមធ្យម",
      value: summary?.averageProfitPerUnit == null
        ? "—"
        : signedMoneyText(summary.averageProfitPerUnit),
      profit: true,
    },
    {
      label: "ចំណេញសរុប",
      value:
        summary?.averageProfitPerUnit == null
          ? "—"
          : signedMoneyText(
              Number(summary.averageProfitPerUnit) *
                Number(summary.totalSoldQuantity || 0)
            ),
      profitAmount:
        summary?.averageProfitPerUnit == null
          ? null
          : Number(summary.averageProfitPerUnit) *
            Number(summary.totalSoldQuantity || 0),
    },
  ];

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
          <FiTrendingUp size={17} />
        </span>
        <h2 className="text-sm font-bold text-slate-900">
          សង្ខេបផលិតផល
        </h2>
      </div>

      {isError ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <span>មិនអាចផ្ទុកសង្ខេបផលិតផលបានទេ</span>
          <button type="button" onClick={onRetry} className="font-semibold underline">
            ព្យាយាមម្តងទៀត
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {metrics.map((metric, index) => (
            <div
              key={metric.label}
              className={`min-w-0 ${index > 1 ? "border-t border-slate-100 pt-2 sm:border-t-0 sm:pt-0" : ""}`}
            >
              <p className="text-[10px] leading-4 text-slate-500 sm:text-[11px]">
                {metric.label}
              </p>
              <p
                className={`mt-0.5 truncate text-xs font-bold tabular-nums sm:text-sm ${
                  metric.profit
                    ? Number(summary?.averageProfitPerUnit) > 0
                      ? "text-emerald-700"
                      : Number(summary?.averageProfitPerUnit) < 0
                        ? "text-rose-700"
                        : "text-slate-800"
                    : "text-slate-800"
                }`}
              >
                {isLoading ? "…" : metric.value}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function SaleHistoryCard({ item }) {
  const quantity = Number(item.quantity || 0);
  const salePrice = Number(item.price || 0);
  const purchasePrice = item.priceIn == null ? null : Number(item.priceIn);
  const profit = purchasePrice == null
    ? null
    : quantity * (salePrice - purchasePrice);

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-sm font-bold text-slate-900">
              អ្នកទិញ:{" "}  {item.customerName || "—"}
            </h3>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
              លក់ចេញ
            </span>
          </div>
        </div>
        <span className="shrink-0 rounded-lg bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600 tabular-nums">
          {dateText(item.saleDate)}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5">
        <div>
          <p className="text-[10px] text-slate-500">ចំនួន </p>
          <p className="mt-0.5 text-xs font-semibold text-slate-800 tabular-nums">
            {quantityText(item.quantity)} 
          </p>
        </div>
        <div>
          <p className="text-[10px] text-slate-500">ថ្លៃទិញ</p>
          <p className="mt-0.5 text-xs font-semibold text-slate-700 tabular-nums">
            {purchasePrice == null ? "—" : moneyText(purchasePrice)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-slate-500">ថ្លៃលក់ </p>
          <p className="mt-0.5 text-xs font-bold text-slate-800 tabular-nums">
            {moneyText(salePrice)}
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-700">
          សរុបលក់: {" "}
          <span className="tabular-nums">{moneyText(quantity * salePrice)}</span>
        </p>

        <p className="text-xs font-semibold text-slate-700">
          លេខលក់: {" "}
          <span className="tabular-nums">{item.saleId}</span>
        </p>

        {profit == null ? (
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500">
            ចំណេញមិនទាន់មានទិន្នន័យ
          </span>
        ) : (
          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-bold tabular-nums ${
              profit >= 0
                ? "bg-emerald-50 text-emerald-700"
                : "bg-rose-50 text-rose-700"
            }`}
          >
           ចំណេញ: {signedMoneyText(profit)} 
          </span>
        )}
      </div>
    </article>
  );
}

function PurchaseHistoryCard({ item }) {
  const quantity = Number(item.quantity || 0);
  const purchasePrice = Number(item.purchasePrice || 0);
  const marketPrice = item.marketPrice == null ? null : Number(item.marketPrice);

  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm sm:p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-sm font-bold text-slate-900">
              ទិញពី :{" "} {item.supplier || "មិនមាន"}
            </h3>
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-blue-700">
              ទិញចូល
            </span>
          </div>
        </div>
        <span className="shrink-0 rounded-lg bg-slate-50 px-2 py-1 text-[10px] font-medium text-slate-600 tabular-nums">
          {dateText(item.purchaseDate)}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5">
        <div>
          <p className="text-[10px] text-slate-500">ចំនួន </p>
          <p className="mt-0.5 text-xs font-semibold text-slate-800 tabular-nums">
            {quantityText(item.quantity)} 
          </p>
        </div>
        <div>
          <p className="text-[10px] text-slate-500">ថ្លៃទិញ</p>
          <p className="mt-0.5 text-xs font-semibold text-slate-700 tabular-nums">
            {moneyText(purchasePrice)}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] text-slate-500">តម្លៃទីផ្សារ</p>
          <p className="mt-0.5 text-xs font-bold text-slate-800 tabular-nums">
            {marketPrice == null ? "—" : moneyText(marketPrice)}
          </p>
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-slate-700">
          ថ្លៃដើមសរុប:{" "}
          <span className="tabular-nums">  {moneyText(quantity * purchasePrice)} </span>
        </p>
        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">
          <FiPackage className="mr-1 inline" size={12} />
          លេខការទិញ: {item.purchaseId}
        </span>
      </div>
    </article>
  );
}

export default function ProductHistory() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [activeFilter, setActiveFilter] = useState("all");

  const productQuery = useQuery({
    queryKey: ["product", id],
    queryFn: () => getProductById(id),
    enabled: Boolean(id),
  });

  const summaryQuery = useQuery({
    queryKey: ["product-history-summary", id],
    queryFn: () => getProductHistorySummary(id),
    enabled: Boolean(id),
  });

  const salesHistoryQuery = useInfiniteQuery({
    queryKey: ["product-sales-history", id],
    queryFn: async ({ pageParam }) => {
      const response = await getProductSalesHistory(id, {
        page: pageParam,
        size: PAGE_SIZE,
      });
      return response.data;
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.last ? undefined : lastPage.number + 1,
    enabled: Boolean(id) && activeFilter !== "purchase",
  });

  const purchaseHistoryQuery = useInfiniteQuery({
    queryKey: ["product-purchase-history", id],
    queryFn: ({ pageParam }) =>
      getProductPurchaseHistory(id, { page: pageParam, size: PAGE_SIZE }),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.last ? undefined : lastPage.number + 1,
    enabled: Boolean(id) && activeFilter !== "sale",
  });

  const activeQueries = activeFilter === "sale"
    ? [salesHistoryQuery]
    : activeFilter === "purchase"
      ? [purchaseHistoryQuery]
      : [salesHistoryQuery, purchaseHistoryQuery];
  const history = useMemo(() => {
    const sales = salesHistoryQuery.data?.pages.flatMap((page) => page.content) ?? [];
    const purchases =
      purchaseHistoryQuery.data?.pages.flatMap((page) => page.content) ?? [];
    const events = [
      ...(activeFilter !== "purchase"
        ? sales.map((item) => ({ ...item, type: "sale" }))
        : []),
      ...(activeFilter !== "sale"
        ? purchases.map((item) => ({ ...item, type: "purchase" }))
        : []),
    ];
    return events.sort((left, right) => {
      const dateDifference =
        new Date(right.saleDate || right.purchaseDate).getTime() -
        new Date(left.saleDate || left.purchaseDate).getTime();
      return dateDifference || Number(right.id) - Number(left.id);
    });
  }, [activeFilter, purchaseHistoryQuery.data, salesHistoryQuery.data]);

  const saleTotal = salesHistoryQuery.data?.pages[0]?.totalElements ?? 0;
  const purchaseTotal = purchaseHistoryQuery.data?.pages[0]?.totalElements ?? 0;
  const totalElements = activeFilter === "sale"
    ? saleTotal
    : activeFilter === "purchase"
      ? purchaseTotal
      : saleTotal + purchaseTotal;
  const isLoadingHistory = activeQueries.some((query) => query.isLoading);
  const failedQueries = activeQueries.filter((query) => query.isError);
  const isFetchingMore = activeQueries.some((query) => query.isFetchingNextPage);
  const hasNextPage = activeQueries.some((query) => query.hasNextPage);
  const productName = productQuery.data?.name ?? history[0]?.productName;

  const refreshHistory = () => {
    activeQueries.forEach((query) => query.refetch());
    summaryQuery.refetch();
    productQuery.refetch();
  };

  const loadMore = () => {
    activeQueries
      .filter((query) => query.hasNextPage)
      .forEach((query) => query.fetchNextPage());
  };

  if (productQuery.isLoading && isLoadingHistory) {
    return (
      <div className="mx-auto flex max-w-3xl items-center justify-center py-20 text-slate-500">
        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
          <FiLoader className="animate-spin text-indigo-600" size={18} />
          <span className="text-sm font-medium">កំពុងផ្ទុក...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3 px-3 py-3 pb-24 sm:px-6 sm:py-5">
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="ត្រឡប់ក្រោយ"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:bg-slate-50 active:scale-95"
        >
          <FiArrowLeft size={19} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-bold tracking-tight text-slate-900 sm:text-lg">
            ប្រវត្តិទិញលក់
          </h1>
          <div className="mt-0.5 flex min-w-0 items-center gap-2 text-xs text-slate-500">
            <span className="truncate font-medium text-slate-700">
              {productName ?? "ផលិតផល"}
            </span>
            {productQuery.data?.stock != null && (
              <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 tabular-nums">
                ស្តុក {quantityText(productQuery.data.stock)}
              </span>
            )}
          </div>
        </div>
        <button
          type="button"
          onClick={refreshHistory}
          aria-label="ធ្វើបច្ចុប្បន្នភាពប្រវត្តិ"
          disabled={activeQueries.some((query) => query.isFetching)}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 shadow-sm transition hover:bg-slate-50 disabled:opacity-50"
        >
          <FiRefreshCw
            size={17}
            className={activeQueries.some((query) => query.isFetching) ? "animate-spin" : ""}
          />
        </button>
      </header>

      {productQuery.isError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <span>មិនអាចផ្ទុកព័ត៌មានផលិតផលបានទេ</span>
          <button type="button" onClick={() => productQuery.refetch()} className="font-semibold underline">
            ព្យាយាមម្តងទៀត
          </button>
        </div>
      )}

      <ProductSummary
        summary={summaryQuery.data}
        isLoading={summaryQuery.isLoading}
        isError={summaryQuery.isError}
        onRetry={() => summaryQuery.refetch()}
      />

      <nav
        aria-label="តម្រងប្រវត្តិផលិតផល"
        className="flex gap-2 overflow-x-auto py-0.5"
      >
        {FILTERS.map((filter) => {
          const count = filter.id === "sale"
            ? saleTotal
            : filter.id === "purchase"
              ? purchaseTotal
              : saleTotal + purchaseTotal;
          const selected = activeFilter === filter.id;
          return (
            <button
              key={filter.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setActiveFilter(filter.id)}
              className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition ${
                selected
                  ? "border-indigo-600 bg-indigo-600 text-white shadow-sm"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {filter.id === "sale" && <FiShoppingCart size={13} />}
              {filter.id === "purchase" && <FiPackage size={13} />}
              {filter.id === "all" && <FiBox size={13} />}
              {filter.label}
              <span className={`text-[10px] tabular-nums ${selected ? "text-indigo-100" : "text-slate-400"}`}>
                {Number(count).toLocaleString()}
              </span>
            </button>
          );
        })}
      </nav>

      {failedQueries.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs text-rose-700">
          <span>មិនអាចផ្ទុកប្រវត្តិ{activeFilter === "all" ? "មួយចំនួន" : ""}បានទេ</span>
          <button
            type="button"
            onClick={() => failedQueries.forEach((query) => query.refetch())}
            className="font-semibold underline"
          >
            ព្យាយាមម្តងទៀត
          </button>
        </div>
      )}

      {history.length === 0 && isLoadingHistory ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white py-10 text-sm text-slate-500">
          <FiLoader className="animate-spin text-indigo-600" size={17} />
          កំពុងផ្ទុកប្រវត្តិ...
        </div>
      ) : history.length === 0 && failedQueries.length > 0 ? null : history.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-10 text-center">
          <FiBox className="mx-auto text-slate-300" size={30} />
          <p className="mt-2 text-sm font-semibold text-slate-700">
            មិនទាន់មានប្រវត្តិ{activeFilter === "sale" ? "លក់" : activeFilter === "purchase" ? "ទិញចូល" : ""}ទេ
          </p>
          <p className="mt-1 text-xs text-slate-500">
            ប្រតិបត្តិការថ្មីនឹងបង្ហាញនៅទីនេះ
          </p>
        </div>
      ) : (
        <section aria-label="បញ្ជីប្រវត្តិផលិតផល" className="space-y-2.5">
          {history.map((item) =>
            item.type === "sale" ? (
              <SaleHistoryCard key={`sale-${item.id}`} item={item} />
            ) : (
              <PurchaseHistoryCard key={`purchase-${item.id}`} item={item} />
            )
          )}
        </section>
      )}

      {history.length > 0 && (
        <div className="flex flex-col items-center gap-2 py-2">
          <p className="text-[11px] text-slate-500 tabular-nums">
            បង្ហាញ {history.length.toLocaleString()} / {Number(totalElements).toLocaleString()} ប្រតិបត្តិការ
          </p>
          {hasNextPage && (
            <button
              type="button"
              onClick={loadMore}
              disabled={isFetchingMore}
              className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isFetchingMore && <FiLoader className="animate-spin" size={14} />}
              {isFetchingMore ? "កំពុងផ្ទុក..." : "ផ្ទុកប្រតិបត្តិការបន្ថែម"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
