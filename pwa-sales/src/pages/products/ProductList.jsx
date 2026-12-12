import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, Link } from "react-router-dom";
import { FiPlus, FiEdit, FiLoader } from "react-icons/fi";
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

export default function ProductList() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);

  const nav = useNavigate();

  const {
    data: productPage,
    isLoading: loading,
    isError,
    error,
  } = useQuery({
    queryKey: ["products", "paged", page, search.trim()],
    queryFn: () => getProductsPage({ page, size: PAGE_SIZE, search: search.trim() }),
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
      <div className="mx-auto max-w-6xl px-3 pb-24 pt-4 sm:px-4">
        <div className="flex justify-center items-center py-10 text-gray-600">
          <FiLoader className="animate-spin mr-2" size={22} />
          កំពុងផ្ទុក...
        </div>
      </div>
    );
  }

  if (isError) {
    console.error(error);
    return (
      <div className="mx-auto max-w-6xl px-3 pb-24 pt-4 sm:px-4">
        <p className="text-red-600">មានបញ្ហាទាញយកទីន្នន័ផលិតផល!</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-3 pb-24 pt-4 sm:px-4">
      {/* Search Bar + Stock In/Out */}
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <input
          type="text"
          placeholder="ស្វែងរកឈ្មោះឬ ប្រភេទផលិតផល..."
          className="min-h-11 w-full min-w-0 rounded-xl border px-4 py-2 shadow-sm md:max-w-xl"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
        />

        {/* Inventory totals stay global while the product rows are paged. */}
        <div className="grid w-full grid-cols-2 gap-2 text-xs font-semibold text-gray-700 md:w-auto md:min-w-[20rem] md:text-sm">
          <div className="min-w-0 rounded-xl border bg-white p-3">
            <p>តម្លៃទិញ</p>
            <p className="mt-1 break-words text-green-700">
              {inventorySummary
                ? currencyFormatter.format(Number(inventorySummary.totalPurchaseValue))
                : summaryError ? "មិនអាចផ្ទុកបាន" : "កំពុងផ្ទុក..."}
            </p>
          </div>
          <div className="min-w-0 rounded-xl border bg-white p-3">
            <p>ការលក់</p>
            <p className="mt-1 break-words text-red-700">
              {inventorySummary
                ? currencyFormatter.format(Number(inventorySummary.totalSalesValue))
                : summaryError ? "មិនអាចផ្ទុកបាន" : "កំពុងផ្ទុក..."}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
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

      {totalPages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(0, current - 1))}
            disabled={page === 0}
            className="rounded border px-3 py-2 disabled:opacity-50"
          >
            Previous
          </button>
          <span>
            Page {page + 1} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))}
            disabled={page >= totalPages - 1}
            className="rounded border px-3 py-2 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      )}

      {/* ✅ Floating Add Button */}
      <Link
        to="/products/add"
        aria-label="បង្កើតផលិតផលថ្មី"
        className="fixed bottom-20 right-4 rounded-full bg-blue-600 p-3 text-white shadow-lg transition hover:bg-blue-700 sm:right-5 sm:p-4"
      >
        <FiPlus size={24} />
      </Link>
    </div>
  );

}

function ProductCard({ product, Purchase, Sale, onEdit }) {
  return (
    <div className="relative rounded-xl border bg-white p-3 shadow-md transition hover:shadow-lg sm:p-4">
      {/* Edit Icon */}
      <button
        type="button"
        aria-label={`Edit ${product.name}`}
        onClick={() => onEdit(product.id)}  // ✅ call edit handler
        className="absolute right-2 top-2 z-10 flex min-h-11 min-w-11 items-center justify-center rounded-full text-blue-600 hover:bg-blue-50 hover:text-blue-800 sm:right-3 sm:top-3"
      >
        <FiEdit size={20} />
      </button>

      <Link
        to={`/products/${product.id}/history`}
        className="block pr-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        aria-label={`View sales history for ${product.name}`}
      >
        <h2 className="mb-2 break-words text-base font-bold sm:text-lg">
          {product.name} ({product.productType})
        </h2>

        <div className="text-sm text-gray-600 space-y-1">
          <div className="space-y-2">
            <p className="flex items-center justify-between gap-2">
              <span className="font-semibold">ចំនួនស្តុក:</span>
              <span
                className={`px-1 py-1 rounded text-white ${product.stock > 10
                  ? "bg-green-600"
                  : product.stock > 0
                    ? "bg-yellow-500"
                    : "bg-red-600"
                  }`}
              >
                {product.stock}
              </span>
            </p>
            <p className="break-words text-right font-semibold">
              {currencyFormatter.format(product.price)}
            </p>
          </div>
        </div>
      </Link>

      {/* Action Buttons */}
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => Purchase(product.id)}
          aria-label={`ទិញចូល ${product.name}`}
          className="min-h-11 min-w-0 flex-1 rounded-lg bg-indigo-500 px-2 py-2 text-sm text-white transition hover:bg-indigo-600"
        >
          ទិញចូល
        </button>
         <button
          type="button"
          onClick={() => Sale(product.id)}
          aria-label={`លក់ ${product.name}`}
          className="min-h-11 min-w-0 flex-1 rounded-lg bg-indigo-500 px-2 py-2 text-sm text-white transition hover:bg-indigo-600"
        >
          លក់
        </button>
      </div>
    </div>
  );
}
