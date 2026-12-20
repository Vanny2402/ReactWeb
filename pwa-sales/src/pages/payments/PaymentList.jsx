import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiLoader,
  FiEdit,
  FiTrash2,
  FiPlus,
  FiSearch,
  FiX,
  FiChevronDown,
} from "react-icons/fi";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";

import paymentApi from "../../api/paymentApi";
import { format2Digit } from "../../utils/formatAmount";
import { applyCustomerDebtChange } from "../../utils/customerCache";
import "./PaymentList.css";

const paymentDateFormatter = new Intl.DateTimeFormat("km-KH", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

function getPaymentDay(payment) {
  return payment.paymentDate?.slice(0, 10) || "unknown";
}

function formatPaymentDay(day) {
  if (day === "unknown") return "មិនមានកាលបរិច្ឆេទ";
  return paymentDateFormatter.format(new Date(`${day}T00:00:00`));
}

function formatPaymentTime(paymentDate) {
  if (!paymentDate) return "";
  return new Date(paymentDate).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

const EMPTY_PAYMENTS = [];

/* ===================== COMPONENT ===================== */
const PaymentList = () => {
  const now = new Date();
  const queryClient = useQueryClient();

  /* ===================== STATE ===================== */
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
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

  const payments = paymentPage?.content ?? EMPTY_PAYMENTS;
  const totalAmount = Number(paymentPage?.totalAmount ?? 0);
  const totalPages = paymentPage?.totalPages ?? 0;
  const totalElements = paymentPage?.totalElements ?? 0;
  const groupedPayments = React.useMemo(() => {
    const groups = new Map();
    payments.forEach((payment) => {
      const day = getPaymentDay(payment);
      if (!groups.has(day)) groups.set(day, { day, amount: 0, payments: [] });
      const group = groups.get(day);
      group.amount += Number(payment.amount || 0);
      group.payments.push(payment);
    });
    return [...groups.values()];
  }, [payments]);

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

  const monthOptions = Array.from({ length: 60 }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - index, 1);
    return { year: date.getFullYear(), month: date.getMonth() + 1 };
  });

  /* ===================== UI ===================== */
  return (
    <div className="mx-auto max-w-4xl px-3 py-3 pb-28 sm:px-6 sm:py-4">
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
        <p role="status" className="mb-1 text-right text-xs font-medium text-slate-500">
          កំពុងធ្វើបច្ចុប្បន្នភាព...
        </p>
      )}

      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-800">ប្រវត្តិការទូទាត់</h2>
        <div className="flex items-center gap-1.5">
          <label className="relative">
            <span className="sr-only">ជ្រើសរើសខែ</span>
            <select
              value={`${filterYear}-${filterMonth}`}
              onChange={(event) => {
                const [year, month] = event.target.value.split("-").map(Number);
                setFilterYear(year);
                setFilterMonth(month);
                setPage(0);
              }}
              className="h-1 max-w-[170px] appearance-none rounded-full border border-slate-200 bg-white py-1 pl-3 pr-8 text-sm font-semibold text-slate-700 shadow-2xs focus:outline-none focus:ring-2 focus:ring-indigo-100"
            >
              {monthOptions.map(({ year, month }) => (
                <option key={`${year}-${month}`} value={`${year}-${month}`}>
                  ខែ{month} {year}
                </option>
              ))}
            </select>
            <FiChevronDown
              size={13}
              className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-500"
            />
          </label>
          <button
            type="button"
            onClick={() => {
              if (searchOpen) {
                setSearch("");
                setDebouncedSearch("");
                setPage(0);
                setSearchOpen(false);
              } else {
                setSearchOpen(true);
              }
            }}
            aria-label={searchOpen ? "បិទការស្វែងរក" : "ស្វែងរក"}
            className="flex h-9 w-9 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100"
          >
            {searchOpen ? <FiX size={18} /> : <FiSearch size={18} />}
          </button>
        </div>
      </div>

      {searchOpen && (
        <div className="mb-3">
        <input
          id="payment-search"
          type="search"
          placeholder="ស្វែងរកតាមឈ្មោះ, ចំណាំ ឬលេខទូទាត់"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 shadow-2xs placeholder:text-slate-400 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
        </div>
      )}

      <section className="mb-3 rounded-xl bg-white px-1 py-2">
        <p className="text-xs font-medium text-slate-500">ប្រាក់បានទទួលសរុប</p>
        <div className="mt-0.5 flex items-end justify-between gap-3">
          <p className="text-3xl font-bold leading-tight tracking-tight text-slate-900 tabular-nums">
            ${format2Digit(totalAmount)}
          </p>
          <p className="pb-1 text-xs text-slate-400 tabular-nums">
            {totalElements} កំណត់ត្រា
          </p>
        </div>
      </section>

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
        <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500 shadow-2xs">
          <div className="mb-2 text-3xl">📭</div>
          <p className="text-sm font-medium">មិនមានការបង់ប្រាក់ទេ</p>
        </div>
      ) : (
        <div className="-mx-3 overflow-hidden border-y border-slate-200 bg-white sm:mx-0 sm:rounded-xl sm:border">
          {groupedPayments.map((group) => (
            <section key={group.day}>
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600 sm:px-4">
                <h3>{formatPaymentDay(group.day)}</h3>
                <span className="tabular-nums">${format2Digit(group.amount)}</span>
              </div>
              {group.payments.map((p) => {
                const isAutoPayment = p.remark?.startsWith("បង់ជាមួយការទិញ#");
                const initials = (p.customer?.name || "CD")
                  .trim()
                  .slice(0, 2)
                  .toUpperCase();
                const avatarColor =
                  Number(p.id) % 2 === 0
                    ? "bg-blue-50 text-blue-600"
                    : "bg-emerald-50 text-emerald-600";

                return (
                  <article
                    key={p.id}
                    className="flex min-h-[76px] items-center gap-3 border-b border-slate-100 px-3 py-2.5 last:border-b-0 sm:px-4"
                  >
                    <div
                      aria-hidden="true"
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${avatarColor}`}
                    >
                      {initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="truncate text-sm font-bold text-slate-900">
                          #{p.id} · {p.customer?.name || "អតិថិជន"}
                        </h3>
                        {isAutoPayment && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700">
                            ស្វ័យប្រវត្តិ
                          </span>
                        )}
                      </div>
                      {p.remark && (
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {p.remark}
                        </p>
                      )}
                      <p className="mt-0.5 text-[11px] text-indigo-400 tabular-nums">
                        {formatPaymentTime(p.paymentDate)}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1">
                      <p className="text-sm font-bold text-emerald-600 tabular-nums">
                        +${format2Digit(p.amount)}
                      </p>
                      <div className="flex items-center gap-0.5">
                        {isAutoPayment ? (
                          <button
                            type="button"
                            disabled
                            aria-label="មិនអាចកែប្រែការទូទាត់ស្វ័យប្រវត្តិបាន"
                            className="rounded p-1 text-slate-300"
                          >
                            <FiEdit size={14} />
                          </button>
                        ) : (
                          <Link
                            to={`/payments/edit/${p.id}`}
                            aria-label={`កែប្រែការទូទាត់ ${p.id}`}
                            className="rounded p-1 text-slate-400 transition hover:bg-indigo-50 hover:text-indigo-600"
                          >
                            <FiEdit size={14} />
                          </Link>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(p.id)}
                          disabled={isAutoPayment}
                          aria-label={`លុបការទូទាត់ ${p.id}`}
                          title={
                            isAutoPayment
                              ? "មិនអាចលុបការទូទាត់ស្វ័យប្រវត្តិបាន"
                              : "លុប"
                          }
                          className="rounded p-1 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <FiTrash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-4 pb-4">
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
      <Link
        to="/payments/add"
        className="add-fab"
        title="បន្ថែមការបង់ប្រាក់"
        aria-label="បន្ថែមការបង់ប្រាក់"
      >
        <FiPlus size={26} />
      </Link>
    </div>
  );
};

export default PaymentList;