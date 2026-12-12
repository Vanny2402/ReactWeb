import { useMemo, useState } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import { FiArrowLeft, FiLoader } from "react-icons/fi";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import customerApi from "../../api/customerApi";
import { formatUsdKhrLine } from "../../utils/formatAmount";

export default function CustomerDetails() {
  const navigate = useNavigate();
  const { id } = useParams();
  const location = useLocation();

  const navState = location.state;
  const customerFromNav =
    navState?.customer != null && typeof navState.customer === "object"
      ? navState.customer
      : navState?.id != null
        ? navState
        : undefined;
  const listRestore =
    navState?.customer != null && typeof navState.customer === "object"
      ? navState.listRestore
      : undefined;

  const [activeTab, setActiveTab] = useState("payment");

  /* ================= QUERIES ================= */
  const customerQuery = useQuery({
    queryKey: ["customer", id],
    queryFn: () => customerApi.getCustomerById(id),
    enabled: !!id,
    placeholderData: customerFromNav,
    staleTime: 60_000,
  });

  const paymentsQuery = useInfiniteQuery({
    queryKey: ["customer-payments", id],
    queryFn: ({ pageParam }) =>
      customerApi.getPaymentHistoryByCustomerId(id, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.last ? undefined : lastPage.number + 1,
    enabled: !!id && activeTab === "payment",
    staleTime: 60_000,
  });

  const salesQuery = useInfiniteQuery({
    queryKey: ["customer-sales", id],
    queryFn: ({ pageParam }) =>
      customerApi.getSaleHistoryByCustomerId(id, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.last ? undefined : lastPage.number + 1,
    enabled: !!id && activeTab === "sale",
    staleTime: 60_000,
  });

  const customer = customerQuery.data;
  const activeHistoryLoading =
    activeTab === "payment"
      ? paymentsQuery.isLoading
      : salesQuery.isLoading;
  const activeHistoryQuery =
    activeTab === "payment" ? paymentsQuery : salesQuery;

  /* ================= MEMO DATA ================= */
  const customerPayments = useMemo(() => {
    return paymentsQuery.data?.pages.flatMap((page) => page.content) ?? [];
  }, [paymentsQuery.data]);

  const customerSales = useMemo(() => {
    return salesQuery.data?.pages.flatMap((page) => page.content) ?? [];
  }, [salesQuery.data]);

  const formatAmount = (val) => Number(val || 0).toFixed(2);
  const historyCount = activeHistoryQuery.data?.pages[0]?.totalElements ?? 0;
  const loadedHistoryCount =
    activeTab === "payment" ? customerPayments.length : customerSales.length;

  /* ================= UI ================= */
  if (customerQuery.isLoading && !customer) {
    return (
      <div className="flex justify-center items-center h-screen text-gray-500">
        <FiLoader className="animate-spin mr-2" size={20} />
        កំពុងផ្ទុក...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex justify-center pb-6 pt-0">
      <div className="w-full max-w-md bg-white rounded-xl shadow-sm overflow-x-clip">

        <div className="p-4 space-y-5">

          <div className="sticky top-0 z-30 -mx-4 px-4 pt-4 pb-2 space-y-3 bg-white">
            <div className="flex items-center">
              <button
                type="button"
                onClick={() =>
                  listRestore
                    ? navigate("/customers", { state: { listRestore } })
                    : navigate(-1)
                }
                aria-label="ត្រឡប់ក្រោយ"
                title="ត្រឡប់ក្រោយ"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-sm transition-colors hover:bg-indigo-700 active:bg-indigo-800"
              >
                <FiArrowLeft size={22} />
              </button>
            </div>

            <div className="bg-indigo-700 rounded-xl flex items-center text-white shadow-sm">
              <div className="flex-1 flex flex-col gap-0.5 px-2 py-2 min-w-0">
                <p className="font-semibold truncate">{customer?.name}</p>
                <p className="text-xs font-semibold truncate">
                  លេខទូរស័ព្ទ : {customer?.phone}
                </p>
              </div>

              <div className="pr-3 text-right text-sm shrink-0">
                <p className="bg-orange-100 text-orange-600 px-2 py-1 rounded-lg inline-block">
                  ត្រូវបង់ {formatUsdKhrLine(customer?.totalDebt)}
                </p>
              </div>
            </div>

            {/* ================= TABS ================= */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              {[
                { id: "payment", label: "ការបង់ប្រាក់" },
                { id: "sale", label: "ការលក់" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`flex-1 py-2 text-sm font-medium rounded-md ${
                    activeTab === t.id
                      ? "bg-white text-indigo-600 shadow"
                      : "text-gray-500"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* ================= LOADING ================= */}
          {activeHistoryLoading && (
            <div className="flex flex-col items-center py-10 text-gray-500">
              <FiLoader className="animate-spin" size={20} />
              <p>កំពុងផ្ទុក...</p>
            </div>
          )}

          {/* ================= PAYMENT ================= */}
          {!activeHistoryLoading &&
            activeHistoryQuery.isError &&
            !activeHistoryQuery.data && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700">
              <p>មិនអាចផ្ទុកប្រវត្តិបានទេ</p>
              <button
                type="button"
                onClick={() => activeHistoryQuery.refetch()}
                className="mt-2 font-semibold underline"
              >
                ព្យាយាមម្តងទៀត
              </button>
            </div>
          )}

          {!activeHistoryLoading &&
            (!activeHistoryQuery.isError || activeHistoryQuery.data) &&
            loadedHistoryCount === 0 && (
              <p className="rounded-lg bg-gray-50 p-6 text-center text-sm text-gray-500">
                {activeTab === "payment"
                  ? "មិនទាន់មានប្រវត្តិការបង់ប្រាក់ទេ"
                  : "មិនទាន់មានប្រវត្តិការលក់ទេ"}
              </p>
            )}

          {!activeHistoryLoading &&
            (!activeHistoryQuery.isError || activeHistoryQuery.data) &&
            activeTab === "payment" &&
            customerPayments.length > 0 && (
            <ul className="text-sm space-y-2">
              {customerPayments.map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800">
                      {new Date(p.paymentDate)
                        .toLocaleDateString("en-GB")
                        .replace(/\//g, "-")}{" "}
                      <span className="text-gray-400">#{p.id}</span>
                    </p>
                    {p.remark && (
                      <p className="truncate text-xs text-gray-500">
                        {p.remark}
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 font-semibold text-gray-800">
                    ${formatAmount(p.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {!activeHistoryLoading &&
            (!activeHistoryQuery.isError || activeHistoryQuery.data) &&
            activeTab === "sale" &&
            customerSales.length > 0 && (
            <ul className="text-sm space-y-2">
              {customerSales.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-gray-800">
                      {new Date(s.createdAt)
                        .toLocaleDateString("en-GB")
                        .replace(/\//g, ".")}{" "}
                      <span className="text-gray-400">#{s.id}</span>
                    </p>
                    {s.itemNames?.length > 0 && (
                      <p className="mt-1 break-words text-xs text-gray-600">
                        {s.itemNames.join(" · ")}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/sales/SaleDetails/${s.id}`, {
                          state: { customer },
                        })
                      }
                      className="mt-1 text-xs font-semibold text-indigo-600 underline"
                    >
                      មើលវិក្កយបត្រ
                    </button>
                  </div>
                  <span className="shrink-0 font-semibold text-gray-800">
                    ${formatAmount(s.totalPrice)}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {!activeHistoryLoading && loadedHistoryCount > 0 && (
            <div className="space-y-3 pb-2 text-center">
              <p className="text-xs text-gray-500">
                បង្ហាញ {loadedHistoryCount} ក្នុងចំណោម {historyCount} កំណត់ត្រា
              </p>
              {activeHistoryQuery.hasNextPage && (
                <button
                  type="button"
                  onClick={() => activeHistoryQuery.fetchNextPage()}
                  disabled={activeHistoryQuery.isFetchingNextPage}
                  className="w-full rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 disabled:opacity-60"
                >
                  {activeHistoryQuery.isFetchingNextPage
                    ? "កំពុងផ្ទុក..."
                    : "ផ្ទុកប្រវត្តិចាស់ៗ"}
                </button>
              )}
              {activeHistoryQuery.isFetchNextPageError && (
                <p className="text-sm text-red-600">
                  មិនអាចផ្ទុកទំព័របន្ទាប់បានទេ
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() =>
              navigate(
                activeTab === "payment"
                  ? `/payments/add/${customer?.id}`
                  : `/sales/ProductSale?customerId=${customer?.id}`,
                { state: { customer } }
              )
            }
            disabled={!customer}
            aria-label={
              activeTab === "payment" ? "បង់ប្រាក់បន្ថែម" : "លក់បន្ថែម"
            }
            title={activeTab === "payment" ? "បង់ប្រាក់បន្ថែម" : "លក់បន្ថែម"}
            className="fixed bottom-20 right-5 z-40 flex items-center justify-center rounded-full bg-blue-600 p-4 text-white shadow-lg transition hover:bg-blue-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg
              stroke="currentColor"
              fill="none"
              strokeWidth="2"
              viewBox="0 0 24 24"
              strokeLinecap="round"
              strokeLinejoin="round"
              height="24"
              width="24"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>

        </div>
      </div>
    </div>
  );
}