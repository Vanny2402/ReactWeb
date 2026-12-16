import { useEffect, useState, Fragment, useMemo } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { FiLoader, FiShoppingBag } from "react-icons/fi";
import purchaseApi from "../../api/purchaseApi";
import TransactionDraftCard from "../../components/TransactionDraftCard";

// =======================
// Khmer Months
// =======================

const khMonths = [
  "មករា", "កុម្ភះ", "មីនា", "មេសា", "ឧសភា", "មិថុនា",
  "កក្កដា", "សីហា", "កញ្ញា", "តុលា", "វិច្ឆិកា", "ធ្នូ",
];

// =======================
// Utils
// =======================

const formatCurrency = (value = 0) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(value);

const toKhmerDigits = (num) =>
  num.toString().replace(/\d/g, (d) =>
    ["០","១","២","៣","៤","៥","៦","៧","៨","៩"][d]
  );

const formatKhDate = (dateStr) => {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  return `${toKhmerDigits(d.getDate())} - ${khMonths[d.getMonth()]}`;
};

// =======================
// Component
// =======================

export default function PurchaseList() {

  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();

  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();
  const currentMonthName = khMonths[now.getMonth()];

  // =======================
  // Load Data
  // =======================

  useEffect(() => {
    const loadPurchases = async () => {
      try {
        setLoading(true);

        const data = await purchaseApi.getPurchasesByMonthYear({
          month: currentMonth,
          year: currentYear,
        });

        setPurchases(data || []);
      } catch (error) {
        console.error("Failed to fetch purchases:", error);
        setPurchases([]);
      } finally {
        setLoading(false);
      }
    };

    loadPurchases();
  }, [currentMonth, currentYear]);

  // =======================
  // Delete
  // =======================

  const handleDelete = async (id) => {
    if (!window.confirm("តើអ្នកប្រាកដថាចង់លុបការទិញនេះ?")) return;

    try {
      await purchaseApi.deletePurchase(id);
      setPurchases((prev) => prev.filter((p) => p.id !== id));
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({
        queryKey: ["product-sales-history"],
        refetchType: "none",
      });
      queryClient.invalidateQueries({
        queryKey: ["product-purchase-history"],
        refetchType: "none",
      });
      queryClient.invalidateQueries({
        queryKey: ["product-history-summary"],
        refetchType: "none",
      });
    } catch (error) {
      console.error("Delete failed:", error);
      alert("លុបមិនបានជោគជ័យ");
    }
  };

  // =======================
  // Memo Total Calculation
  // =======================

  const totalThisMonth = useMemo(() => {
    return purchases.reduce(
      (sum, p) => sum + (p.totalPrice || 0),
      0
    );
  }, [purchases]);

  // =======================
  // Loading State
  // =======================

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-slate-600">
        <FiLoader className="mr-2 animate-spin text-indigo-600" size={26} />
        <span className="text-sm font-medium">កំពុងផ្ទុក...</span>
      </div>
    );
  }

  // =======================
  // Render
  // =======================

  return (
    <div className="mx-auto max-w-6xl px-2.5 py-3 pb-24 sm:px-6 sm:py-5">
      <TransactionDraftCard
        storageKey="myinvoice.purchase-draft"
        title="សេចក្តីព្រាងការទិញ"
        to="/purchases/add"
      />

      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-xs sm:rounded-2xl">
        <table className="w-full table-fixed border-collapse text-left text-xs sm:min-w-[540px] sm:table-auto sm:text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-100/90 text-[11px] font-semibold text-slate-700 sm:text-xs">
              <th className="w-[38%] border-r border-slate-200 px-2 py-2 sm:w-auto sm:px-3 sm:py-2.5">
                ផលិតផល
              </th>
              <th className="w-[16%] border-r border-slate-200 px-1.5 py-2 text-right sm:w-auto sm:px-3 sm:py-2.5 sm:text-left">
                ចំនួន
              </th>
              <th className="w-[22%] border-r border-slate-200 px-1.5 py-2 text-right sm:w-auto sm:px-3 sm:py-2.5 sm:text-left">
                តម្លៃ
              </th>
              <th className="w-[24%] px-1.5 py-2 text-right sm:w-auto sm:px-3 sm:py-2.5 sm:text-left">
                សរុប
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            {purchases.map((p) => (
              <Fragment key={p.id}>

                {/* Header Row */}
                <tr className="bg-amber-200/90 font-semibold text-slate-900">
                  <td colSpan={4} className="border-b border-amber-300/80 px-2 py-2 sm:px-3">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-xs sm:text-sm">
                      <span className="tabular-nums">លេខសម្គាល់ {p.id}</span>
                      <span>{formatKhDate(p.createdAt)}</span>
                      {p.fromSaleDrafts && (
                        <span className="inline-flex items-center gap-1 rounded bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-800">
                          <FiShoppingBag size={12} />
                          ពីការលក់ព្រាង
                        </span>
                      )}
                      <span className="max-w-[120px] truncate font-medium text-slate-800 sm:max-w-none">
                        {p.supplier}
                      </span>

                      <button
                        type="button"
                        onClick={() => handleDelete(p.id)}
                        className="rounded-md bg-white/85 px-2 py-0.5 text-[11px] font-semibold text-red-600 transition hover:bg-red-50 hover:text-red-700 sm:rounded-lg sm:px-2.5 sm:py-1 sm:text-xs"
                      >
                        លុប
                      </button>
                    </div>
                  </td>
                </tr>

                {/* Items */}
                {p.items?.length ? (
                  p.items.map((item, i) => (
                    <tr
                      key={`${p.id}-${i}`}
                      className="transition-colors hover:bg-slate-50/80"
                    >
                      <td className="break-words border-r border-slate-200 px-2 py-2 font-medium text-slate-800 sm:px-3">
                        {item.name}
                      </td>
                      <td className="border-r border-slate-200 px-1.5 py-2 text-right text-slate-700 tabular-nums sm:px-3 sm:text-left">
                        {item.quantity}
                      </td>
                      <td className="border-r border-slate-200 px-1.5 py-2 text-right text-slate-700 tabular-nums sm:px-3 sm:text-left">
                        {formatCurrency(item.price)}
                      </td>
                      <td className="px-1.5 py-2 text-right font-medium text-slate-900 tabular-nums sm:px-3 sm:text-left">
                        {formatCurrency(item.lineTotal)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-2 py-3 text-center text-xs italic text-slate-500 sm:px-3"
                    >
                      មិនមានទំនិញ
                    </td>
                  </tr>
                )}

                {/* Total */}
                <tr className="bg-slate-100/90 font-semibold">
                  <td
                    colSpan={3}
                    className="border-r border-slate-200 px-2 py-2 text-xs text-red-600 tabular-nums sm:px-3 sm:text-sm"
                  >
                    សរុបការទិញលេខ {p.id}
                  </td>
                  <td className="px-1.5 py-2 text-right text-slate-900 tabular-nums sm:px-3 sm:text-left">
                    {formatCurrency(p.totalPrice)}
                  </td>
                </tr>

              </Fragment>
            ))}
          </tbody>
        </table>
      </div>

      {/* Monthly Total */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200/80 bg-blue-50/60 px-3 py-2.5 text-sm font-bold text-slate-800 sm:mt-4 sm:justify-end sm:rounded-2xl sm:px-4 sm:py-3 sm:text-lg">
        <span>សរុបការទិញខែនេះ ({currentMonthName})</span>
        <span className="text-blue-600 tabular-nums">
          {formatCurrency(totalThisMonth)}
        </span>
      </div>

      {/* Add Button */}
      <div className="mt-4 sm:mt-5">
        <Link
          to="/purchases/add"
          className="block w-full rounded-xl bg-blue-600 py-3 text-center text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 active:scale-[0.99] sm:text-base"
        >
          បន្ថែមការទិញ
        </Link>
      </div>

    </div>
  );
}