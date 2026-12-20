import { memo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, Link } from "react-router-dom";
import { FiPlus, FiEdit, FiLoader, FiSearch } from "react-icons/fi";
import {
  getProductInventorySummary,
  getProductsPage,
} from "../../api/productApi.js";

const PAGE_SIZE = 24;
const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
});

function formatInventoryAmount(value, isError) {
  if (value !== undefined && value !== null) {
    return currencyFormatter.format(Number(value));
  }
  return isError ? "មិនអាចផ្ទុកបាន" : "កំពុងផ្ទុក...";
}

function getStockBadgeClass(stock) {
  if (stock > 10) return "bg-emerald-600 text-white";
  if (stock > 0) return "bg-amber-500 text-white";
  return "bg-rose-600 text-white";
}

export default function ProductList() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  const nav = useNavigate();
  const trimmedSearch = search.trim();

  const {
    data: productPage,
    isLoading: loading,
    isFetching,
    isError,
    error,
  } = useQuery({
    queryKey: ["products", "paged", page, trimmedSearch],
    queryFn: () =>
      getProductsPage({ page, size: PAGE_SIZE, search: trimmedSearch }),
    placeholderData: (previousData) => previousData,
    staleTime: 60_000,
  });

  const {
    data: inventorySummary,
    isError: summaryError,
  } = useQuery({
    queryKey: ["products", "inventory-summary"],
    queryFn: getProductInventorySummary,
    staleTime: 60_000,
  });

  const products = productPage?.content ?? [];
  const totalPages = productPage?.totalPages ?? 0;

  function handlePurchas(id) {
    nav(`/purchases/add?productId=${id}`);
  }
  function handleEdit(id) {
    nav(`/products/edit/${id}`);
  }
  function handleSale(id) {
    nav(`/sales/ProductSale?productId=${id}`);
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl p-4 pb-24">
        <div className="flex items-center justify-center py-12 text-slate-600">
          <FiLoader className="mr-2 animate-spin text-indigo-600" size={22} />
          <span className="text-sm font-medium">កំពុងផ្ទុក...</span>
        </div>
      </div>
    );
  }

  if (isError) {
    console.error(error);
    return (
      <div className="mx-auto max-w-7xl p-4 pb-24">
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-700">
          មិនអាចទាញទិន្នន័យផលិតផលបានទេ!
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl p-3.5 pb-24 sm:p-4 sm:px-6">
      {/* Search Bar + Stock In/Out Summary */}
      <div className="mb-4 flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-xs sm:mb-6 sm:gap-4 sm:p-4 md:flex-row md:items-center">
        <div className="relative w-full md:w-1/2">
          <FiSearch
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
            size={17}
          />
          <input
            type="text"
            placeholder="ស្វែងរកឈ្មោះឬ ប្រភេទផលិតផល..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pr-4 pl-10 text-sm text-slate-800 shadow-2xs transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </div>

        {/* Inventory totals stay global while the product rows are paged. */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-sm font-semibold text-slate-700">
          {isFetching && !loading && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600">
              <FiLoader className="animate-spin" size={14} />
              កំពុងធ្វើបច្ចុប្បន្នភាព
            </span>
          )}
          <span>
            តម្លៃទិញ:{" "}
            <span className="text-emerald-600 tabular-nums">
              {formatInventoryAmount(
                inventorySummary?.totalPurchaseValue,
                summaryError
              )}
            </span>
          </span>
          <span>
            ការលក់:{" "}
            <span className="text-rose-600 tabular-nums">
              {formatInventoryAmount(
                inventorySummary?.totalSalesValue,
                summaryError
              )}
            </span>
          </span>
        </div>
      </div>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 shadow-xs">
          មិនមានផលិតផលត្រូវនឹងការស្វែងរកទេ
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              Purchase={handlePurchas}
              Sale={handleSale}
              onEdit={handleEdit}
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(0, current - 1))}
            disabled={page === 0 || isFetching}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            ទំព័រក្រោយ
          </button>
          <span className="text-sm font-medium text-slate-700 tabular-nums">
            {page + 1} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() =>
              setPage((current) => Math.min(totalPages - 1, current + 1))
            }
            disabled={page >= totalPages - 1 || isFetching}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            បន្ទាប់
          </button>
        </div>
      )}

      {/* ✅ Floating Add Button */}
      <Link
        to="/products/add"
        aria-label="បន្ថែមផលិតផល"
        className="fixed right-4 bottom-20 z-20 rounded-full bg-blue-600 p-4 text-white shadow-lg transition hover:bg-blue-700 active:scale-95 sm:right-5"
      >
        <FiPlus size={24} />
      </Link>
    </div>
  );
}

const ProductCard = memo(function ProductCard({
  product,
  Purchase,
  Sale,
  onEdit,
}) {
  const isOut = product.stock <= 0;

  return (
    <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-xs transition active:bg-slate-50/40 sm:p-4 sm:hover:-translate-y-0.5 sm:hover:shadow-md">
      {/* Row 1: Title + Same-Line Actions */}
      <div className="flex items-start justify-between gap-2">
        <Link
          to={`/products/${product.id}/history`}
          className="min-w-0 flex-1 rounded-lg leading-snug focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          aria-label={`View sales history for ${product.name}`}
        >
          <h2 className="line-clamp-2 text-[15px] font-bold text-slate-900 sm:text-base">
            {product.name}{" "}
            {product.productType && (
              <span className="font-normal text-slate-500">
                ({product.productType})
              </span>
            )}
          </h2>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => Purchase(product.id)}
            className="inline-flex min-h-9 items-center justify-center rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 text-xs font-semibold whitespace-nowrap text-indigo-700 transition hover:bg-indigo-100 active:scale-95"
          >
            ទិញចូល
          </button>

          <button
            type="button"
            onClick={() => Sale(product.id)}
            disabled={isOut}
            className="inline-flex min-h-9 items-center justify-center rounded-lg bg-indigo-600 px-3 text-xs font-semibold whitespace-nowrap text-white shadow-2xs transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400"
          >
            លក់
          </button>

          <button
            type="button"
            onClick={() => onEdit(product.id)}
            aria-label={`កែសម្រួល ${product.name}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600 active:scale-95"
          >
            <FiEdit size={16} />
          </button>
        </div>
      </div>

      {/* Row 2: Stock & Price Metadata */}
      <Link
        to={`/products/${product.id}/history`}
        className="mt-2.5 flex items-center justify-between gap-2 rounded-md text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        aria-label={`View sales history for ${product.name}`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 text-xs font-semibold text-slate-600 sm:text-sm">
            ចំនួនស្តុក:
          </span>
          <span
            className={`rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums ${getStockBadgeClass(
              product.stock
            )}`}
          >
            {product.stock}
          </span>
        </div>

        <span className="shrink-0 text-sm font-bold text-slate-900 tabular-nums sm:text-base">
          {currencyFormatter.format(product.price)}
        </span>
      </Link>
    </div>
  );
});