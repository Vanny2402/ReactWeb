import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FiArrowLeft, FiChevronLeft, FiChevronRight, FiLoader } from "react-icons/fi";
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
  const totalPages = Math.max(1, historyQuery.data?.totalPages ?? 1);
  const totalElements = historyQuery.data?.totalElements ?? history.length;
  const productName = productQuery.data?.name ?? history[0]?.productName;

  if (productQuery.isLoading && historyQuery.isLoading) {
    return (
      <div className="mx-auto flex max-w-6xl items-center justify-center py-20 text-slate-500">
        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-5 py-3.5 shadow-sm">
          <FiLoader className="animate-spin text-blue-600" size={18} />
          <span className="text-sm font-medium">កំពុងផ្ទុក...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-3 py-4 pb-24 sm:px-6 sm:py-6">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="ត្រឡប់ក្រោយ"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 shadow-xs transition hover:bg-slate-50 active:scale-95"
          >
            <FiArrowLeft size={19} />
          </button>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              ប្រវត្តិលក់ផលិតផល
            </h1>
            <p className="truncate text-sm text-slate-500">
              {productName ?? "ផលិតផល"}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {historyQuery.isFetching && !historyQuery.isLoading && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700">
              <FiLoader className="animate-spin" size={13} />
              កំពុងធ្វើបច្ចុប្បន្នភាព
            </span>
          )}
          {history.length > 0 && (
            <span className="rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-2xs tabular-nums">
              សរុប: {Number(totalElements).toLocaleString()}
            </span>
          )}
        </div>
      </div>

      {/* Product warning banner */}
      {productQuery.isError && (
        <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          មិនអាចផ្ទុកព័ត៌មានផលិតផលបានទេ
        </div>
      )}

      {/* Main Content */}
      {historyQuery.isError && !historyQuery.data ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center">
          <p className="text-sm font-medium text-rose-700">
            មិនអាចផ្ទុកប្រវត្តិលក់បានទេ
          </p>
          <button
            type="button"
            onClick={() => historyQuery.refetch()}
            className="mt-3 inline-flex items-center rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-rose-700"
          >
            ព្យាយាមម្តងទៀត
          </button>
        </div>
      ) : history.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-xs">
          <p className="text-sm font-medium text-slate-500">
            មិនទាន់មានប្រវត្តិលក់ផលិតផលនេះទេ
          </p>
        </div>
      ) : (
        <>
          {/* Mobile View: Cards */}
          <div className="space-y-3 md:hidden">
            {history.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs transition"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-slate-900">
                      {item.productName}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      អតិថិជន: <span className="font-medium text-slate-700">{item.customerName}</span>
                    </p>
                  </div>
                  <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600 tabular-nums">
                    {formatDateAMPM(item.saleDate)}
                  </span>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs">
                  <div>
                    <p className="text-[11px] text-slate-500">ចំនួន</p>
                    <p className="mt-0.5 font-semibold text-slate-800 tabular-nums">
                      {Number(item.quantity).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500">ទិញចូល</p>
                    <p className="mt-0.5 font-medium text-slate-700 tabular-nums">
                      {item.priceIn == null ? "គ្មាន" : `$${format2Digit(item.priceIn)}`}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-500">លក់ចេញ</p>
                    <p className="mt-0.5 font-bold text-emerald-700 tabular-nums">
                      ${format2Digit(item.price)}
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Tablet & Desktop View: Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs md:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-semibold tracking-wide text-slate-600">
                    <th className="px-4 py-3.5">ផលិតផល</th>
                    <th className="px-4 py-3.5">ថ្ងៃលក់</th>
                    <th className="px-4 py-3.5">អតិថិជន</th>
                    <th className="px-4 py-3.5 text-right">ចំនួន</th>
                    <th className="px-4 py-3.5 text-right">តម្លៃទិញចូល/ឯកតា (FIFO)</th>
                    <th className="px-4 py-3.5 text-right">តម្លៃលក់ចេញ/ឯកតា</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {history.map((item) => (
                    <tr
                      key={item.id}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="px-4 py-3.5 font-medium text-slate-900">
                        {item.productName}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600 tabular-nums">
                        {formatDateAMPM(item.saleDate)}
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">
                        {item.customerName}
                      </td>
                      <td className="px-4 py-3.5 text-right font-medium text-slate-800 tabular-nums">
                        {Number(item.quantity).toLocaleString()}
                      </td>
                      <td className="px-4 py-3.5 text-right text-slate-600 tabular-nums">
                        {item.priceIn == null ? (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                            មិនមានទិន្នន័យ
                          </span>
                        ) : (
                          `$${format2Digit(item.priceIn)}`
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold text-emerald-700 tabular-nums">
                        ${format2Digit(item.price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-2xs sm:justify-center sm:gap-6">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(0, current - 1))}
              disabled={page === 0 || historyQuery.isFetching}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
            >
              <FiChevronLeft size={16} />
              មុន
            </button>

            <span className="text-xs font-medium text-slate-600 tabular-nums sm:text-sm">
              ទំព័រ <strong className="text-slate-900">{page + 1}</strong> / {totalPages}
            </span>

            <button
              type="button"
              onClick={() =>
                setPage((current) => Math.min(totalPages - 1, current + 1))
              }
              disabled={page >= totalPages - 1 || historyQuery.isFetching}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 sm:text-sm"
            >
              បន្ទាប់
              <FiChevronRight size={16} />
            </button>
          </div>
        </>
      )}
    </div>
  );
}