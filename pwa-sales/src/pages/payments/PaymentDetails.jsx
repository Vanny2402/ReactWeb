import { useQuery } from "@tanstack/react-query";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import {
  FiArrowLeft,
  FiCalendar,
  FiEdit2,
  FiFileText,
  FiLoader,
  FiShoppingCart,
  FiUser,
} from "react-icons/fi";
import paymentApi from "../../api/paymentApi";
import { formatKHR, formatUsdKhrLine, khrFromUsd } from "../../utils/formatAmount";

function formatPaymentDate(value) {
  if (!value) return "មិនមានកាលបរិច្ឆេទ";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "មិនមានកាលបរិច្ឆេទ"
    : date.toLocaleString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
}

export default function PaymentDetails() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const paymentQuery = useQuery({
    queryKey: ["payment", id],
    queryFn: async () => {
      const response = await paymentApi.getPaymentById(id);
      return response.data;
    },
    enabled: Boolean(id),
    staleTime: 30_000,
  });

  const payment = paymentQuery.data;
  const customer = payment?.customer || location.state?.customer;

  if (paymentQuery.isLoading) {
    return (
      <div className="flex min-h-[50dvh] items-center justify-center gap-2 text-sm text-slate-600">
        <FiLoader className="animate-spin text-indigo-600" size={22} />
        កំពុងផ្ទុកព័ត៌មានការបង់ប្រាក់...
      </div>
    );
  }

  if (paymentQuery.isError || !payment) {
    return (
      <div className="mx-auto max-w-lg space-y-3 px-3 py-5">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="inline-flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          <FiArrowLeft size={17} />
          ត្រឡប់ក្រោយ
        </button>
        <div role="alert" className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center">
          <p className="text-sm font-semibold text-rose-800">
            មិនអាចផ្ទុកព័ត៌មានការបង់ប្រាក់ #{id} បានទេ។
          </p>
          <button
            type="button"
            onClick={() => paymentQuery.refetch()}
            className="mt-3 rounded-lg bg-rose-100 px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-200"
          >
            ព្យាយាមម្តងទៀត
          </button>
        </div>
      </div>
    );
  }

  const amount = Number(payment.amount || 0);

  return (
    <main className="mx-auto w-full max-w-lg space-y-4 px-3 py-3 pb-24 sm:px-5 sm:py-5">
      <header className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex min-h-10 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-slate-700 hover:bg-slate-100"
        >
          <FiArrowLeft size={18} />
          ត្រឡប់ក្រោយ
        </button>
        <Link
          to={`/payments/edit/${payment.id}`}
          className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-indigo-700 shadow-sm hover:bg-indigo-50"
          aria-label="កែប្រែការបង់ប្រាក់"
          title="កែប្រែការបង់ប្រាក់"
        >
          <FiEdit2 size={17} />
        </Link>
      </header>

      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-800 via-indigo-700 to-violet-700 p-4 text-white shadow-md sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-indigo-100">ព័ត៌មានការបង់ប្រាក់</p>
            <h1 className="mt-1 text-lg font-bold">លេខទូទាត់ #{payment.id}</h1>
          </div>
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
            <FiFileText size={21} />
          </span>
        </div>
        <div className="mt-4 border-t border-white/20 pt-3">
          <p className="text-xs font-medium text-indigo-100">ទឹកប្រាក់បានបង់</p>
          <p className="mt-1 text-3xl font-bold tracking-tight tabular-nums">
            ${amount.toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-indigo-100 tabular-nums">
            ≈ ៛{formatKHR(khrFromUsd(amount))}
          </p>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <dl className="divide-y divide-slate-100">
          <div className="flex items-start gap-3 p-4">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
              <FiUser size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <dt className="text-xs font-medium text-slate-500">អតិថិជន</dt>
              <dd className="mt-1 font-semibold text-slate-900">
                {customer?.name || `អតិថិជន #${customer?.id ?? "—"}`}
              </dd>
              {customer?.phone && (
                <dd className="mt-0.5 text-xs text-slate-500">{customer.phone}</dd>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3 p-4">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <FiCalendar size={17} />
            </span>
            <div>
              <dt className="text-xs font-medium text-slate-500">ថ្ងៃ និងម៉ោងបង់ប្រាក់</dt>
              <dd className="mt-1 font-semibold text-slate-900 tabular-nums">
                {formatPaymentDate(payment.paymentDate)}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-3 p-4">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <FiFileText size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <dt className="text-xs font-medium text-slate-500">ចំណាំ</dt>
              <dd className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-800">
                {payment.remark?.trim() || "មិនមានចំណាំ"}
              </dd>
            </div>
          </div>
        </dl>
      </section>

      {payment.sale?.id && (
        <button
          type="button"
          onClick={() => navigate(`/sales/SaleDetails/${payment.sale.id}`, { state: { customer } })}
          className="flex min-h-12 w-full items-center justify-between gap-3 rounded-2xl border border-indigo-100 bg-indigo-50/70 px-4 text-sm font-semibold text-indigo-800 hover:bg-indigo-100"
        >
          <span className="flex items-center gap-2">
            <FiShoppingCart size={17} />
            មើលការលក់ #{payment.sale.id}
          </span>
          <span className="text-xs font-medium">{formatUsdKhrLine(payment.sale.totalPrice)}</span>
        </button>
      )}

      <div className="rounded-xl bg-slate-50 px-4 py-3 text-center text-xs text-slate-500">
        លេខទូទាត់ #{payment.id}
      </div>
    </main>
  );
}
