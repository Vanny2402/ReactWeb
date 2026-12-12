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
    initialData: customerFromNav,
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
      <div className="flex h-screen items-center justify-center bg-gray-50 text-sm font-medium text-gray-500">
        <FiLoader className="mr-2 animate-spin text-indigo-600" size={20} />
        កំពុងផ្ទុក...
      </div>
    );
  }

  return (
    <div className="flex min-h-screen justify-center bg-gray-50 pb-24 pt-0">
      <div className="w-full max-w-md overflow-x-clip rounded-xl bg-white shadow-sm">
        <div className="space-y-4 p-4">
          {/* ================= STICKY HEADER & TABS ================= */}
          <div className="sticky top-14 z-30 -mx-4 space-y-3 border-b border-gray-100 bg-white/95 px-4 pb-3 pt-3 backdrop-blur-xs">
            <div className="rounded-xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-blue-600 p-3 text-white shadow-sm">
              <div className="flex items-start gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    listRestore
                      ? navigate("/customers", { state: { listRestore } })
                      : navigate(-1)
                  }
                  aria-label="ត្រឡប់ក្រោយ"
                  title="ត្រឡប់ក្រោយ"
                  className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20 active:scale-95 active:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  <FiArrowLeft size={20} />
                </button>

                <div className="min-w-0 flex-1">
                  <h1 className="break-words text-base font-bold leading-normal tracking-tight text-white">
                    {customer?.name}
                  </h1>
                  <p className="mt-0.5 break-words text-xs font-medium leading-normal text-indigo-100">
                    លេខទូរស័ព្ទ : {customer?.phone || "∅​ មិនមាន"}
                  </p>

                <div className="mt-1 flex items-center justify-between rounded-lg bg-white/12 py-1.5 backdrop-blur-xs">
                <span className="rounded-md bg-orange-100 px-2 py-0.5 text-right text-xs font-bold leading-normal text-orange-700 shadow-2xs">
                  ទឹកប្រាក់ត្រូវ​​បង់​: {formatUsdKhrLine(customer?.totalDebt)}
                </span>
              </div>
                </div>
                
              </div>

            </div>

            {/* ================= TABS ================= */}
            <div className="flex rounded-xl bg-gray-100 p-1">
              {[
                { id: "payment", label: "ការបង់ប្រាក់" },
                { id: "sale", label: "ការលក់" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-all ${activeTab === t.id
                      ? "bg-white text-indigo-600 shadow-xs"
                      : "text-gray-500 hover:text-gray-700"
                    }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* ================= LOADING ================= */}
          {activeHistoryLoading && (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-gray-500">
              <FiLoader className="animate-spin text-indigo-600" size={22} />
              <p>កំពុងផ្ទុក...</p>
            </div>
          )}

          {/* ================= ERROR ================= */}
          {!activeHistoryLoading &&
            activeHistoryQuery.isError &&
            !activeHistoryQuery.data && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700">
                <p>មិនអាចផ្ទុកប្រវត្តិបានទេ</p>
                <button
                  type="button"
                  onClick={() => activeHistoryQuery.refetch()}
                  className="mt-2 inline-block rounded-lg bg-red-100 px-3 py-1 text-xs font-semibold text-red-800 transition-colors hover:bg-red-200"
                >
                  ព្យាយាមម្តងទៀត
                </button>
              </div>
            )}

          {/* ================= EMPTY STATE ================= */}
          {!activeHistoryLoading &&
            (!activeHistoryQuery.isError || activeHistoryQuery.data) &&
            loadedHistoryCount === 0 && (
              <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/70 px-4 py-10 text-center text-sm text-gray-500">
                {activeTab === "payment"
                  ? "មិនទាន់មានប្រវត្តិការបង់ប្រាក់ទេ"
                  : "មិនទាន់មានប្រវត្តិការលក់ទេ"}
              </div>
            )}

          {/* ================= PAYMENT LIST ================= */}
          {!activeHistoryLoading &&
            (!activeHistoryQuery.isError || activeHistoryQuery.data) &&
            activeTab === "payment" &&
            customerPayments.length > 0 && (
              <ul className="space-y-2.5 text-sm">
                {customerPayments.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-gray-200/80 bg-gray-50/80 px-3.5 py-3 shadow-2xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-700">
                        {new Date(p.paymentDate)
                          .toLocaleDateString("en-GB")
                          .replace(/\//g, "-")}{" "}
                        <span className="ml-1 rounded bg-gray-200/70 px-1.5 py-0.5 text-xs font-semibold text-gray-600">
                          #{p.id}
                        </span>
                      </p>
                      {p.remark && (
                        <p className="mt-1 break-words text-xs leading-normal text-gray-500">
                          {p.remark}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-base font-bold text-emerald-700">
                      ${formatAmount(p.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

          {/* ================= SALE LIST ================= */}
          {!activeHistoryLoading &&
            (!activeHistoryQuery.isError || activeHistoryQuery.data) &&
            activeTab === "sale" &&
            customerSales.length > 0 && (
              <ul className="space-y-2.5 text-sm">
                {customerSales.map((s) => (
                  <li
                    key={s.id}
                    className="rounded-xl border border-gray-200/80 bg-gray-50/80 shadow-2xs transition-colors hover:border-indigo-200 hover:bg-indigo-50/30 active:bg-indigo-50/50"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/sales/SaleDetails/${s.id}`, {
                          state: { customer },
                        })
                      }
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-700">
                          {new Date(s.createdAt)
                            .toLocaleDateString("en-GB")
                            .replace(/\//g, ".")}
                        </p>
                        {s.itemNames?.length > 0 && (
                          <p className="mt-0.5 break-words text-xs font-semibold leading-normal text-gray-500">
                            {s.itemNames.join(", ")}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-base font-bold text-gray-900">
                        ${formatAmount(s.totalPrice)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

          {/* ================= PAGINATION FOOTER ================= */}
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

          {/* ================= FLOATING ACTION BUTTON ================= */}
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
            className="fixed bottom-20 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg
              stroke="currentColor"
              fill="none"
              strokeWidth="2.2"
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