import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FiArrowLeft, FiLoader } from "react-icons/fi";
import { getProductById } from "../../api/productApi";
import { getProductSalesHistory } from "../../api/saleApi";
import { format2Digit, formatDateAMPM } from "../../utils/formatAmount";

const PAGE_SIZE = 20;

export default function ProductHistory() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [page, setPage] = useState(0);

  const productQuery = useQuery({
    queryKey: ["product", id],
    queryFn: () => getProductById(id),
    enabled: Boolean(id),
  });

  const historyQuery = useQuery({
    queryKey: ["product-sales-history", id, page],
    queryFn: async () => {
      const response = await getProductSalesHistory(id, {
        page,
        size: PAGE_SIZE,
      });
      return response.data;
    },
    enabled: Boolean(id),
    placeholderData: (previousData) => previousData,
  });

  const history = historyQuery.data?.content ?? [];
  const totalPages = historyQuery.data?.totalPages ?? 0;
  const productName = productQuery.data?.name ?? history[0]?.productName;

  if (productQuery.isLoading && historyQuery.isLoading) {
    return (
      <div className="flex justify-center items-center py-10 text-gray-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        កំពុងផ្ទុក...
      </div>
    );
  }

  return (
    <div className="p-4 pb-24">
      <div className="mb-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="ត្រឡប់ក្រោយ"
          className="flex h-10 w-10 items-center justify-center rounded-full border text-gray-700 hover:bg-gray-100"
        >
          <FiArrowLeft size={20} />
        </button>
        <div className="min-w-0">
          <h1 className="text-lg font-bold text-gray-800">ប្រវត្តិលក់ផលិតផល</h1>
          <p className="truncate text-sm text-gray-600">
            {productName ?? "ផលិតផល"}
          </p>
        </div>
      </div>

      {productQuery.isError && (
        <div className="mb-3 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          មិនអាចផ្ទុកព័ត៌មានផលិតផលបានទេ
        </div>
      )}

      {historyQuery.isError && !historyQuery.data ? (
        <div className="rounded-lg bg-red-50 p-4 text-center text-sm text-red-700">
          <p>មិនអាចផ្ទុកប្រវត្តិលក់បានទេ</p>
          <button
            type="button"
            onClick={() => historyQuery.refetch()}
            className="mt-2 font-semibold underline"
          >
            ព្យាយាមម្តងទៀត
          </button>
        </div>
      ) : history.length === 0 ? (
        <p className="rounded-lg bg-white p-6 text-center text-sm text-gray-500 shadow-sm">
          មិនទាន់មានប្រវត្តិលក់ផលិតផលនេះទេ
        </p>
      ) : (
        <>
          <div className="space-y-2 sm:hidden">
            {history.map((item) => (
              <article
                key={item.id}
                className="rounded-lg border border-gray-100 bg-white p-3 shadow-sm"
              >
                <div className="flex justify-between gap-3">
                  <p className="font-semibold text-gray-800">
                    {item.productName}
                  </p>
                  <p className="shrink-0 text-xs text-gray-500">
                    {formatDateAMPM(item.saleDate)}
                  </p>
                </div>
                <p className="mt-1 text-sm text-gray-600">
                  អតិថិជន: {item.customerName}
                </p>
                <div className="mt-2 flex justify-between text-sm">
                  <span>ចំនួន: {Number(item.quantity).toLocaleString()}</span>
                  <span className="font-semibold">
                    តម្លៃលក់ចេញ/ឯកតា: ${format2Digit(item.price)}
                  </span>
                </div>
                <div className="mt-1 text-right text-sm text-gray-600">
                  តម្លៃទិញចូល/ឯកតា (FIFO):{" "}
                  {item.priceIn == null
                    ? "មិនមានទិន្នន័យ"
                    : `$${format2Digit(item.priceIn)}`}
                </div>
              </article>
            ))}
          </div>

          <div className="hidden overflow-x-auto rounded-lg bg-white shadow-sm sm:block">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-3 py-3">ផលិតផល</th>
                  <th className="px-3 py-3">ថ្ងៃលក់</th>
                  <th className="px-3 py-3">អតិថិជន</th>
                  <th className="px-3 py-3 text-right">ចំនួន</th>
                  <th className="px-3 py-3 text-right">តម្លៃទិញចូល/ឯកតា (FIFO)</th>
                  <th className="px-3 py-3 text-right">តម្លៃលក់ចេញ/ឯកតា</th>
                </tr>
              </thead>
              <tbody>
                {history.map((item) => (
                  <tr key={item.id} className="border-t">
                    <td className="px-3 py-3 font-medium">{item.productName}</td>
                    <td className="px-3 py-3">{formatDateAMPM(item.saleDate)}</td>
                    <td className="px-3 py-3">{item.customerName}</td>
                    <td className="px-3 py-3 text-right">
                      {Number(item.quantity).toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-right">
                      {item.priceIn == null
                        ? "មិនមានទិន្នន័យ"
                        : `$${format2Digit(item.priceIn)}`}
                    </td>
                    <td className="px-3 py-3 text-right">
                      ${format2Digit(item.price)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              disabled={page === 0 || historyQuery.isFetching}
              className="rounded border bg-white px-3 py-2 disabled:opacity-50"
            >
              មុន
            </button>
            <span className="text-sm text-gray-600">
              ទំព័រ {page + 1} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() =>
                setPage((current) => Math.min(totalPages - 1, current + 1))
              }
              disabled={page >= totalPages - 1 || historyQuery.isFetching}
              className="rounded border bg-white px-3 py-2 disabled:opacity-50"
            >
              បន្ទាប់
            </button>
          </div>
        </>
      )}
    </div>
  );
}
