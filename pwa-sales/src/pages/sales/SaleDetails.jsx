import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import saleApi from "../../api/saleApi";
import { FiLoader } from "react-icons/fi";
import { formatUsdKhrLine, USD_TO_KHR_RATE } from "../../utils/formatAmount";

export default function SaleDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [sale, setSale] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSale = async () => {
      try {
        const res = await saleApi.getSaleById(id);
        setSale(res.data || res);
      } catch (err) {
        console.error("Error fetching sale:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchSale();
  }, [id]);

  if (loading) {
    return (
      <div className="flex min-h-[100dvh] items-center justify-center gap-2 text-sm text-slate-600">
        <FiLoader className="animate-spin" size={26} />
        <span>កំពុងផ្ទុក...</span>
      </div>
    );
  }

  if (!sale) {
    return (
      <div className="mx-auto w-full max-w-2xl px-3 py-6 sm:px-5">
        <div className="space-y-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-center">
          <p className="text-sm font-semibold text-rose-600">Sale not found</p>
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="w-full rounded-xl bg-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-300 active:scale-[0.99] sm:text-sm"
          >
            ថយក្រោយ
          </button>
        </div>
      </div>
    );
  }

  const total = Number(sale.totalPrice ?? 0);
  const paid = Number(sale.paidAmount ?? 0);
  const debt = Number(sale.debt ?? 0);

  return (
    <div className="mx-auto w-full max-w-2xl space-y-2.5 px-2.5 py-2.5 sm:px-5 sm:py-4">
      {/* Header Card */}
      <section className="space-y-1 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs sm:p-4">
        <h2 className="text-base font-bold break-words text-blue-600 sm:text-xl">
          លេខការលក់ #{sale.id} - {sale.customer?.name}
        </h2>
        <p className="text-xs font-bold text-slate-500 tabular-nums sm:text-sm">
          {new Date(sale.createdAt).toLocaleString()}
        </p>
        {sale.convertedFromDraft && (
          <p className="text-xs font-semibold text-emerald-700">✓ បម្លែងពីការលក់ព្រាង</p>
        )}
      </section>

      {/* Items Card */}
      <section className="space-y-2 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs sm:p-4">
        <h3 className="text-xs font-bold tracking-wide text-slate-800 sm:text-sm">
          បញ្ជីផលិតផល
        </h3>

        <ul className="divide-y divide-slate-200">
          {sale.items?.map((item, idx) => (
            <li
              key={idx}
              className="flex items-center justify-between gap-2 py-2 text-xs text-slate-800 first:pt-1 last:pb-1 sm:text-sm"
            >
              <span className="min-w-0 font-medium break-words text-slate-800">
                {item.product?.name}
              </span>
              <span className="shrink-0 text-right text-slate-700 tabular-nums">
                {item.qty} × ${Number(item.price ?? 0).toFixed(2)} = $
                {Number(item.lineTotal ?? 0).toFixed(2)}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {/* Payment Summary Card */}
      <section className="space-y-2 rounded-2xl border border-slate-200/90 bg-slate-50/90 p-3 text-xs text-slate-800 shadow-2xs sm:p-4 sm:text-sm">
        <p className="flex flex-wrap items-baseline justify-between gap-1">
          <span className="font-semibold text-slate-700">ចំនួនទឹកប្រាក់សរុប :</span>
          <span className="font-semibold text-blue-700 tabular-nums">
            {formatUsdKhrLine(total)}
          </span>
        </p>
        <p className="flex flex-wrap items-baseline justify-between gap-1">
          <span className="font-semibold text-slate-700">បានបង់:</span>
          <span className="font-medium text-slate-900 tabular-nums">
            {formatUsdKhrLine(paid)}
          </span>
        </p>
        <p className="flex flex-wrap items-baseline justify-between gap-1">
          <span className="font-semibold text-slate-700">ជំពាក់:</span>
          <span className="font-semibold text-rose-700 tabular-nums">
            {formatUsdKhrLine(debt)}
          </span>
        </p>
        <p className="border-t border-slate-200 pt-2 text-[11px] text-slate-600 tabular-nums sm:text-xs">
          FX = {USD_TO_KHR_RATE} (1$ = {USD_TO_KHR_RATE.toLocaleString()} ៛)
        </p>
      </section>

      {/* Back Button */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="w-full rounded-xl bg-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-800 transition hover:bg-slate-300 active:scale-[0.99] sm:text-sm"
      >
        ថយក្រោយ
      </button>
    </div>
  );
}