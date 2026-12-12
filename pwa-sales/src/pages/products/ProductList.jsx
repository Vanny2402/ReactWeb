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
      <div className="p-4 pb-24">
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
      <div className="p-4 pb-24">
        <p className="text-red-600">មិនអាចទាញទិន្នន័យផលិតផលបានទេ!</p>
      </div>
    );
  }

  return (
    <div className="p-4 pb-24">
      {/* Search Bar + Stock In/Out */}
      <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
        <input
          type="text"
          placeholder="ស្វែងរកតាមឈ្មោះ ឬ ប្រភេទផលិតផល..."
          className="w-full md:w-1/2 border px-4 py-2 rounded-xl shadow-sm"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(0);
          }}
        />

        {/* Inventory totals stay global while the product rows are paged. */}
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap gap-6 text-sm font-semibold text-gray-700">
            <span>
              តម្លៃទិញចូលស្តុកនៅសល់ (FIFO):{" "}
              <span className="text-green-600">
                {inventorySummary
                  ? currencyFormatter.format(Number(inventorySummary.totalPurchaseValue))
                  : summaryError ? "មិនអាចផ្ទុកបាន" : "កំពុងផ្ទុក..."}
              </span>
            </span>
            <span>
              តម្លៃលក់ប៉ាន់ស្មានស្តុកបច្ចុប្បន្ន:{" "}
              <span className="text-red-600">
                {inventorySummary
                  ? currencyFormatter.format(Number(inventorySummary.totalSalesValue))
                  : summaryError ? "មិនអាចផ្ទុកបាន" : "កំពុងផ្ទុក..."}
              </span>
            </span>
          </div>
          {Number(inventorySummary?.productsWithUnpricedStock ?? 0) > 0 && (
            <p className="text-xs font-normal text-amber-700">
              ស្តុកនៅសល់របស់ផលិតផល {inventorySummary.productsWithUnpricedStock} មុខ
              មិនមានប្រវត្តិទិញចូល ដូច្នេះមិនបានរាប់ក្នុងតម្លៃទិញចូលទេ។
            </p>
          )}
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
        className="fixed bottom-20 right-5 bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-700 transition"
      >
        <FiPlus size={24} />
      </Link>
    </div>
  );

}

function ProductCard({ product, Purchase, Sale, onEdit }) {
  return (
    <div className="bg-white shadow-md rounded-xl p-4 hover:shadow-lg transition border relative">
      {/* Edit Icon */}
      <button
        onClick={() => onEdit(product.id)}  // ✅ call edit handler
        className="absolute top-3 right-3 z-10 text-blue-600 hover:text-blue-800"
      >
        <FiEdit size={20} />
      </button>

      <Link
        to={`/products/${product.id}/history`}
        className="block pr-8 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
        aria-label={`View sales history for ${product.name}`}
      >
        <h2 className="text-lg font-bold mb-2">
          {product.name} ({product.productType})
        </h2>

        <div className="text-sm text-gray-600 space-y-1">
          <p className="flex items-center justify-between">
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
            <span className="ml-4 font-semibold">
              {currencyFormatter.format(product.price)}
            </span>
          </p>
        </div>
      </Link>

      {/* Action Buttons */}
      <div className="mt-3 flex gap-2">
        <button
          onClick={() => Purchase(product.id)}
          className="flex-1 bg-indigo-500 text-white py-2 rounded-lg hover:bg-indigo-600 transition"
        >
          ទិញចូល
        </button>
         <button
          onClick={() => Sale(product.id)}
          className="flex-1 bg-indigo-500 text-white py-2 rounded-lg hover:bg-indigo-600 transition"
        >
          លក់
        </button>
      </div>
    </div>
  );
}
