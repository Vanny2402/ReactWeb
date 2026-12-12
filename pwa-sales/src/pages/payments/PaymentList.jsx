import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FiLoader, FiEdit, FiTrash2, FiPlus } from "react-icons/fi";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";

import paymentApi from "../../api/paymentApi";
import { format2Digit, formatDateAMPM } from "../../utils/formatAmount";
import { applyCustomerDebtChange } from "../../utils/customerCache";
import "./PaymentList.css";

/* ===================== COMPONENT ===================== */
const PaymentList = () => {
  const now = new Date();
  const queryClient = useQueryClient();

  /* ===================== STATE ===================== */
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(0);
  const [deleting, setDeleting] = useState(false);

  /* Default = current year & month */
  const [filterYear, setFilterYear] = useState(now.getFullYear());
  const [filterMonth, setFilterMonth] = useState(now.getMonth() + 1); // 1–12

  /* ===================== LOAD DATA ===================== */
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const {
    data: paymentPage,
    isLoading,
    isFetching,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["payment-report-page", filterYear, filterMonth, debouncedSearch, page],
    queryFn: async () => {
      const response = await paymentApi.getPaymentReportPage({
        year: filterYear,
        month: filterMonth,
        search: debouncedSearch,
        page,
        size: 25,
      });
      return response.data;
    },
    placeholderData: keepPreviousData,
  });

  const payments = paymentPage?.content ?? [];
  const totalAmount = Number(paymentPage?.totalAmount ?? 0);
  const totalPages = paymentPage?.totalPages ?? 0;
  const totalElements = paymentPage?.totalElements ?? 0;

  /* ===================== ACTIONS ===================== */
  const handleDelete = async (id) => {
    if (!window.confirm("តើអ្នកពិតជាចង់លុបការបង់ប្រាក់នេះមែនទេ?")) return;

    try {
      setDeleting(true);
      await paymentApi.removePayment(id);
      const payment = payments.find(
        (item) => String(item.id) === String(id)
      );
      if (payment?.customer?.id != null) {
        applyCustomerDebtChange(queryClient, payment.customer.id, payment.amount);
      }
      queryClient.invalidateQueries({
        queryKey: ["payment-report-page"],
        refetchType: "none",
      });
    } catch (err) {
      console.error(err);
      alert("❌ មិនអាចលុបការបង់ប្រាក់បានទេ!");
    } finally {
      setDeleting(false);
    }
  };

  /* ===================== UI ===================== */
  return (
    <div className="payment-list mx-auto max-w-4xl px-3 py-4 sm:px-6">
      {/* LOADING */}
      {(isLoading || deleting) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-[1px]">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 py-3 shadow-sm">
            <FiLoader className="animate-spin text-indigo-600" size={22} />
            <span className="text-sm font-medium text-slate-700">
              កំពុងដំណើរការ...
            </span>
          </div>
        </div>
      )}
      {isFetching && !isLoading && !deleting && (
        <p role="status" className="mb-2 text-right text-xs font-medium text-slate-500">
          កំពុងធ្វើបច្ចុប្បន្នភាព...
        </p>
      )}

      {/* FILTER BAR */}
      <div className="flex flex-col gap-2 rounded-2xl border border-slate-200/80 bg-white p-3 shadow-2xs sm:flex-row sm:items-center">
        {/* SEARCH */}
        <input
          type="text"
          placeholder="ស្វែងរកតាមឈ្មោះ, ចំណាំ ឬ លេខទូទាត់"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="search-bar w-full flex-1 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-sm text-slate-800 transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
        />

        {/* YEAR & MONTH ON 1 LINE */}
        <div className="flex w-full shrink-0 items-center gap-2 sm:w-auto">
          <select
            value={filterYear}
            onChange={(e) => {
              setFilterYear(Number(e.target.value));
              setPage(0);
            }}
            className="search-bar flex-1 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm font-medium text-slate-700 transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none sm:flex-none"
          >
            {Array.from({ length: 5 }, (_, i) => {
              const year = now.getFullYear() - 2 + i;
              return (
                <option key={year} value={year}>
                  {year}
                </option>
              );
            })}
          </select>

          <select
            value={filterMonth}
            onChange={(e) => {
              setFilterMonth(Number(e.target.value));
              setPage(0);
            }}
            className="search-bar flex-1 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm font-medium text-slate-700 transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none sm:flex-none"
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                ខែ{i + 1}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* TOTAL */}
      <div className="monthly-total mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200/70 bg-emerald-50/60 px-4 py-2.5 text-sm text-slate-800">
        <strong className="text-emerald-900 tabular-nums">
          ប្រាក់បានទទួលសរុប: ${totalAmount.toFixed(2)}
        </strong>
        <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-600 shadow-2xs tabular-nums">
          ({totalElements} កំណត់ត្រា)
        </span>
      </div>

      {/* LIST */}
      {isError && !paymentPage ? (
        <div
          role="alert"
          className="empty-state mt-4 rounded-2xl border border-rose-200 bg-rose-50/70 p-6 text-center text-rose-700"
        >
          <p className="text-sm font-medium">❌ មិនអាចទាញយកការបង់ប្រាក់បានទេ!</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-lg bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700"
          >
            ព្យាយាមម្តងទៀត
          </button>
        </div>
      ) : !isLoading && payments.length === 0 ? (
        <div className="empty-state mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-2xs">
          <div className="empty-icon mb-2 text-3xl">📭</div>
          <p className="text-sm font-medium">មិនមានការបង់ប្រាក់ទេ</p>
        </div>
      ) : (
        <div className="card-list mt-3 space-y-2.5">
          {payments.map((p) => {
            const isAutoPayment =
              p.remark?.startsWith("បង់ជាមួយការទិញ#");

            return (
              <div
                key={p.id}
                className="payment-card rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition hover:border-slate-300 hover:shadow-xs"
              >
                <div className="card-header flex items-start justify-between gap-2">
                  <h3 className="customer-name text-sm font-bold text-blue-600 sm:text-base">
                    #{p.id} / {p.customer?.name}
                  </h3>

                  <div className="inline-actions flex shrink-0 items-center gap-1.5">
                    {/* DELETE */}
                    <button
                      type="button"
                      onClick={() => handleDelete(p.id)}
                      disabled={isAutoPayment}
                      className={`icon-btn delete-icon rounded-lg p-1.5 text-rose-600 transition hover:bg-rose-50 ${
                        isAutoPayment
                          ? "cursor-not-allowed opacity-40 hover:bg-transparent"
                          : ""
                      }`}
                      title={
                        isAutoPayment
                          ? "មិនអាចលុបបានទេ (Auto Payment)"
                          : "លុប"
                      }
                    >
                      <FiTrash2 size={16} />
                    </button>

                    {/* EDIT */}
                    {isAutoPayment ? (
                      <button
                        type="button"
                        disabled
                        className="icon-btn edit-icon cursor-not-allowed rounded-lg p-1.5 text-slate-500 opacity-30"
                        title="មិនអាចកែប្រែបានទេ (Auto Payment)"
                      >
                        <FiEdit size={16} />
                      </button>
                    ) : (
                      <Link
                        to={`/payments/edit/${p.id}`}
                        className="icon-btn edit-icon rounded-lg p-1.5 text-indigo-600 transition hover:bg-indigo-50"
                        title="កែប្រែ"
                      >
                        <FiEdit size={16} />
                      </Link>
                    )}
                  </div>
                </div>

                <p className="mt-2 flex justify-between text-sm text-slate-900">
                  <span className="font-bold tabular-nums">
                    💵 ទឹកប្រាក់បង់: ${format2Digit(p.amount)}
                  </span>
                </p>

                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  <strong>📅</strong>{" "}
                  <span className="tabular-nums">{formatDateAMPM(p.paymentDate)}</span>
                  {p.remark ? (
                    <span className="ml-1.5 text-slate-700">{p.remark}</span>
                  ) : null}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-5 flex items-center justify-center gap-4 pb-20">
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(0, current - 1))}
            disabled={page === 0 || isFetching}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            មុន
          </button>
          <span className="text-sm font-medium text-slate-600 tabular-nums">
            {page + 1} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))}
            disabled={page >= totalPages - 1 || isFetching}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            បន្ទាប់
          </button>
        </div>
      )}

      {/* ADD BUTTON */}
      <Link to="/payments/add" className="add-fab" title="បន្ថែមការបង់ប្រាក់">
        <FiPlus size={26} />
      </Link>
    </div>
  );
};

export default PaymentList;