import {
  FiCalendar,
  FiCheckCircle,
  FiFileText,
  FiLoader,
  FiRefreshCw,
  FiShoppingCart,
} from "react-icons/fi";
import {formatUsdKhrLine,formatKHR, khrFromUsd } from "../../../utils/formatAmount";

const money = (value) => Number(value || 0).toFixed(2);
const paymentStatusLabels = {
  PAID: {
    label: "បានបង់",
    className: "bg-emerald-100 text-emerald-700",
  },
  PARTIAL: {
    label: "បង់បានខ្លះ",
    className: "bg-amber-100 text-amber-800",
  },
  UNPAID: {
    label: "មិនទាន់បង់",
    className: "bg-rose-100 text-rose-700",
  },
};

function formatDate(value, separator = "-") {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("en-GB").replace(/\//g, separator);
}

export default function CustomerHistoryPanel({
  activeTab,
  activeHistoryLoading,
  activeHistoryQuery,
  historyCount,
  loadedHistoryCount,
  payments,
  sales,
  onOpenPayment,
  onOpenSale,
  onRefreshSales,
  isRefreshingSales,
}) {
  const isPayment = activeTab === "payment";
  const errorStatus = activeHistoryQuery.error?.response?.status;
  const errorMessage =
    activeHistoryQuery.error?.response?.data?.message ||
    activeHistoryQuery.error?.response?.data?.error;

  return (
    <>
      <div className="flex items-center justify-between gap-2 px-1 pt-1">
        <h2 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <FiFileText className="text-indigo-600" />
          {isPayment ? "ប្រវត្តិការបង់ប្រាក់" : "ប្រវត្តិការលក់"}
        </h2>
        <div className="flex items-center gap-2">
          {!isPayment && (
            <button
              type="button"
              onClick={onRefreshSales}
              disabled={isRefreshingSales}
              aria-label="ធ្វើបច្ចុប្បន្នភាពប្រវត្តិការលក់"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-indigo-600 transition hover:bg-indigo-50 disabled:opacity-50"
            >
              <FiRefreshCw className={isRefreshingSales ? "animate-spin" : ""} size={15} />
            </button>
          )}
          <span className="text-xs font-medium text-slate-500">
            {activeHistoryLoading ? "កំពុងផ្ទុក..." : `${historyCount} កំណត់ត្រា`}
          </span>
        </div>
      </div>

      {activeHistoryLoading && (
        <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-gray-500">
          <FiLoader className="animate-spin text-indigo-600" size={22} />
          <p>កំពុងផ្ទុក...</p>
        </div>
      )}

      {!activeHistoryLoading && activeHistoryQuery.isError && (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700">
          <p>មិនអាចផ្ទុកប្រវត្តិបានទេ</p>
          {errorStatus && <p className="mt-1 text-xs">HTTP {errorStatus}</p>}
          {errorMessage && <p className="mt-1 break-words text-xs">{errorMessage}</p>}
          <button
            type="button"
            onClick={() => activeHistoryQuery.refetch()}
            className="mt-2 inline-block rounded-lg bg-red-100 px-3 py-1 text-xs font-semibold text-red-800 transition-colors hover:bg-red-200"
          >
            ព្យាយាមម្តងទៀត
          </button>
        </div>
      )}

      {!activeHistoryLoading &&
        (!activeHistoryQuery.isError || activeHistoryQuery.data) &&
        loadedHistoryCount === 0 && (
          <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/70 px-4 py-10 text-center text-sm text-gray-500">
            {isPayment
              ? "មិនទាន់មានប្រវត្តិការបង់ប្រាក់ទេ"
              : "មិនទាន់មានប្រវត្តិការលក់ទេ"}
          </div>
        )}

      {!activeHistoryLoading &&
        (!activeHistoryQuery.isError || activeHistoryQuery.data) &&
        isPayment &&
        payments.length > 0 && (
          <ul className="space-y-2.5 text-sm">
            {payments.map((payment) => (
              <li key={payment.id}>
                <button
                  type="button"
                  onClick={() => onOpenPayment(payment)}
                  className="flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white px-3 py-3 text-left shadow-sm transition-colors hover:border-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 sm:px-3.5"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                    <FiCalendar size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-slate-800">
                      {formatDate(payment.paymentDate)}{" "}
                    </span>
                    {payment.remark && (
                      <span className="mt-0.5 line-clamp-2 block break-words text-xs leading-normal text-slate-500">
                        {payment.remark}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    <span className="block text-sm font-bold text-emerald-700">
                      ${money(payment.amount)}
                    </span>
                    <span className="mt-0.5 block text-[10px] font-medium text-slate-500">
                      ≈ ៛{formatUsdKhrLine(payment.amount)}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}

      {!activeHistoryLoading &&
        (!activeHistoryQuery.isError || activeHistoryQuery.data) &&
        !isPayment &&
        sales.length > 0 && (
          <ul className="space-y-2.5 text-sm">
            {sales.map((sale) => {
              const status = paymentStatusLabels[sale.paymentStatus] || paymentStatusLabels.UNPAID;
              return (
                <li
                  key={sale.id}
                  className="rounded-xl border border-gray-200/80 bg-gray-50/80 shadow-2xs transition-colors hover:border-indigo-200 hover:bg-indigo-50/30 active:bg-indigo-50/50"
                >
                  <button
                    type="button"
                    onClick={() => onOpenSale(sale)}
                    className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 sm:px-3.5"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                      <FiShoppingCart size={18} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center gap-1.5 font-semibold text-slate-800">
                        {formatDate(sale.createdAt, ".")}
                        <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-bold ${status.className}`}>
                          {sale.paymentStatus === "PAID" && <FiCheckCircle size={11} />}
                          {status.label}
                        </span>
                      </span>
                      {sale.itemNames?.length > 0 && (
                        <span className="mt-0.5 line-clamp-2 block break-words text-xs font-medium leading-normal text-slate-500">
                          {sale.itemNames.join(", ")}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0 text-right tabular-nums">
                      <span className="block text-sm font-bold text-slate-900">
                        ${money(sale.totalPrice)}
                      </span>
                      <span className="mt-0.5 block text-[10px] font-medium text-slate-500">
                        ≈ ៛{formatUsdKhrLine(sale.totalPrice)}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}

      {!activeHistoryLoading && loadedHistoryCount > 0 && (
        <div className="space-y-3 pt-1 text-center">
          <p className="text-xs font-medium text-gray-400">
            បង្ហាញ {loadedHistoryCount} ក្នុងចំណោម {historyCount} កំណត់ត្រា
          </p>
          {activeHistoryQuery.hasNextPage && (
            <button
              type="button"
              onClick={() => activeHistoryQuery.fetchNextPage()}
              disabled={activeHistoryQuery.isFetchingNextPage}
              className="w-full rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 active:scale-[0.99] disabled:opacity-60"
            >
              {activeHistoryQuery.isFetchingNextPage
                ? "កំពុងផ្ទុក..."
                : "ផ្ទុកប្រវត្តិចាស់ៗ"}
            </button>
          )}
          {activeHistoryQuery.isFetchNextPageError && (
            <p className="text-xs font-medium text-red-600">
              មិនអាចផ្ទុកទំព័របន្ទាប់បានទេ
            </p>
          )}
        </div>
      )}
    </>
  );
}
