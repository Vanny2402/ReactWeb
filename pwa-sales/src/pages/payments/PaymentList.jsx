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
    <div className="payment-list">
      {/* LOADING */}
      {(isLoading || deleting) && (
        <div className="fixed inset-0 flex justify-center items-center bg-white bg-opacity-80 z-50">
          <FiLoader className="animate-spin mr-2 text-gray-600" size={24} />
          <span className="text-gray-700">កំពុងដំណើរការ...</span>
        </div>
      )}
      {isFetching && !isLoading && !deleting && (
        <p role="status" className="text-right text-xs text-gray-500">
          កំពុងធ្វើបច្ចុប្បន្នភាព...
        </p>
      )}

      {/* FILTER BAR */}
      <div className="flex gap-2">
        {/* SEARCH */}
        <input
          type="text"
          placeholder="ស្វែងរកតាមឈ្មោះ, ចំណាំ ឬ លេខទូទាត់"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="search-bar"
        />

        {/* YEAR SELECT */}
        <select
          value={filterYear}
          onChange={(e) => {
            setFilterYear(Number(e.target.value));
            setPage(0);
          }}
          className="search-bar"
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

        {/* MONTH SELECT (#) */}
        <select
          value={filterMonth}
          onChange={(e) => {
            setFilterMonth(Number(e.target.value));
            setPage(0);
          }}
          className="search-bar"
        >
          {Array.from({ length: 12 }, (_, i) => (
            <option key={i + 1} value={i + 1}>
              ខែ{i + 1}
            </option>
          ))}
        </select>
      </div>

      {/* TOTAL */}
      <div className="monthly-total mt-2">
        <strong>ប្រាក់បានទទួលសរុប: ${totalAmount.toFixed(2)}</strong>
        <span className="ml-2 text-xs text-gray-500">
          ({totalElements} កំណត់ត្រា)
        </span>
      </div>

      {/* LIST */}
      {isError && !paymentPage ? (
        <div role="alert" className="empty-state">
          <p>❌ មិនអាចទាញយកការបង់ប្រាក់បានទេ!</p>
          <button type="button" onClick={() => refetch()}>
            ព្យាយាមម្តងទៀត
          </button>
        </div>
      ) : !isLoading && payments.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon">📭</div>
          <p>មិនមានការបង់ប្រាក់ទេ</p>
        </div>
      ) : (
        <div className="card-list mt-1">
          {payments.map((p) => {
            const isAutoPayment =
              p.remark?.startsWith("បង់ជាមួយការទិញ#");

            return (
              <div key={p.id} className="payment-card mt-1">
                <div className="card-header">
                  <h3 className="customer-name text-blue-500">
                    #{p.id} / {p.customer?.name}
                  </h3>

                  <div className="inline-actions">
                    {/* DELETE */}
                    <button
                      onClick={() => handleDelete(p.id)}
                      disabled={isAutoPayment}
                      className={`icon-btn delete-icon ${
                        isAutoPayment
                          ? "opacity-40 cursor-not-allowed"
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
                        disabled
                        className="icon-btn edit-icon opacity-30 cursor-not-allowed"
                        title="មិនអាចកែប្រែបានទេ (Auto Payment)"
                      >
                        <FiEdit size={16} />
                      </button>
                    ) : (
                      <Link
                        to={`/payments/edit/${p.id}`}
                        className="icon-btn edit-icon"
                        title="កែប្រែ"
                      >
                        <FiEdit size={16} />
                      </Link>
                    )}
                  </div>
                </div>

                <p className="flex justify-between">
                  <span className="font-bold">
                    💵 ទឹកប្រាក់បង់: ${format2Digit(p.amount)}
                  </span>
                </p>

                <p>
                  <strong>📅</strong>{" "}
                  {formatDateAMPM(p.paymentDate)} {p.remark}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-4 pb-20">
          <button
            type="button"
            onClick={() => setPage((current) => Math.max(0, current - 1))}
            disabled={page === 0 || isFetching}
            className="rounded border px-3 py-2 disabled:opacity-50"
          >
            មុន
          </button>
          <span className="text-sm text-gray-600">
            {page + 1} / {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage((current) => Math.min(totalPages - 1, current + 1))}
            disabled={page >= totalPages - 1 || isFetching}
            className="rounded border px-3 py-2 disabled:opacity-50"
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
