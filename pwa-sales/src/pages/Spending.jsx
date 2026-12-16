import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FiBriefcase,
  FiFileText,
  FiLoader,
  FiPieChart,
  FiPlus,
  FiTrash2,
  FiTrendingDown,
  FiUser,
} from "react-icons/fi";
import spendingApi from "../api/spendingApi";
import NumericKeypadInput from "../components/NumericKeypadInput";

function businessDate() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Phnom_Penh",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
}

function monthEnd(month, today) {
  if (!month) return "";
  const [year, monthNumber] = month.split("-").map(Number);
  const lastDay = new Date(year, monthNumber, 0).getDate();
  return month === today.slice(0, 7)
    ? today
    : `${month}-${String(lastDay).padStart(2, "0")}`;
}

function monthLabel(month) {
  if (!month) return "--";
  const [year, monthNumber] = month.split("-");
  return `${monthNumber}-${year.slice(-2)}`;
}

function money(value) {
  return Number(value || 0).toFixed(2);
}

function errorText(error) {
  return error.response?.data?.message ||
    error.response?.data?.error ||
    "មិនអាចរក្សាទុកទិន្នន័យបានទេ។ សូមព្យាយាមម្ដងទៀត។";
}

const categoryLabel = {
  BUSINESS: "ចំណាយអាជីវកម្ម",
  PERSONAL: "ចំណាយផ្ទាល់ខ្លួន",
};

export default function Spending() {
  const queryClient = useQueryClient();
  const today = businessDate();
  const currentMonth = today.slice(0, 7);
  const [startMonth, setStartMonth] = useState(currentMonth);
  const [endMonth, setEndMonth] = useState(currentMonth);
  const [activeTab, setActiveTab] = useState("PERSONAL");
  const [showAddForm, setShowAddForm] = useState(false);
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(today);
  const [remark, setRemark] = useState("");
  const [formError, setFormError] = useState("");

  const startDate = startMonth ? `${startMonth}-01` : "";
  const endDate = monthEnd(endMonth, today);
  const validRange = Boolean(startMonth && endMonth && startMonth <= endMonth);
  const reportQuery = useQuery({
    queryKey: ["spending", startDate, endDate],
    queryFn: () => spendingApi.getSpendingReport({ startDate, endDate }),
    enabled: validRange,
  });

  const createMutation = useMutation({
    mutationFn: spendingApi.createSpendingRecord,
    onSuccess: async () => {
      setDescription("");
      setAmount("");
      setRemark("");
      setDate(today);
      setFormError("");
      setShowAddForm(false);
      await queryClient.invalidateQueries({ queryKey: ["spending"] });
    },
    onError: (error) => setFormError(errorText(error)),
  });

  const deleteMutation = useMutation({
    mutationFn: spendingApi.deleteSpendingRecord,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["spending"] });
    },
  });

  const report = reportQuery.data;
  const records = report?.records ?? [];
  const businessTotal = Number(report?.businessTotal ?? 0);
  const personalTotal = Number(report?.personalTotal ?? 0);
  const combinedTotal = Number(report?.combinedTotal ?? 0);
  const businessShare = combinedTotal > 0
    ? Math.round((businessTotal / combinedTotal) * 100)
    : 0;
  const personalShare = combinedTotal > 0 ? 100 - businessShare : 0;
  const averageExpense = records.length > 0 ? combinedTotal / records.length : 0;
  const largestExpense = records.reduce(
    (largest, record) => Math.max(largest, Number(record.amount || 0)),
    0
  );
  const filteredRecords = activeTab === "ALL"
    ? records
    : records.filter((record) => record.category === activeTab);
  const tabLabels = {
    PERSONAL: "ផ្ទាល់ខ្លួន",
    BUSINESS: "ចំណាយការលក់",
    ALL: "ទាំងអស់",
  };

  const submit = (event) => {
    event.preventDefault();
    setFormError("");
    const parsedAmount = Number(amount);
    if (!description.trim() || !Number.isFinite(parsedAmount) || parsedAmount <= 0 || !date) {
      setFormError("សូមបញ្ចូលចំណងជើង កាលបរិច្ឆេទ និងទឹកប្រាក់ត្រឹមត្រូវ។");
      return;
    }
    createMutation.mutate({
      category: "PERSONAL",
      description: description.trim(),
      amount: parsedAmount,
      date,
      remark: remark.trim(),
    });
  };

  return (
    <section className="mx-auto max-w-4xl space-y-4 px-3 py-3 pb-6 sm:px-4 sm:py-5">
      <header className="flex min-w-0 items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-100 text-teal-700">
            <FiTrendingDown size={20} />
          </span>
          <h1 className="truncate text-sm font-bold text-slate-900 sm:text-xl">កំណត់ត្រាចំណាយ</h1>
        </div>
        <div className="flex shrink-0 items-center gap-1.5" aria-label="ជ្រើសរើសខែវិភាគ">
          <label className="relative flex h-9 w-14 items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-sm">
            <span>{monthLabel(startMonth)}</span>
            <span className="sr-only">ខែចាប់ផ្តើម</span>
            <input
              type="month"
              aria-label="ខែចាប់ផ្តើម"
              value={startMonth}
              max={endMonth}
              onChange={(event) => setStartMonth(event.target.value)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
          <span className="text-xs text-slate-400">–</span>
          <label className="relative flex h-9 w-14 items-center justify-center rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 shadow-sm">
            <span>{monthLabel(endMonth)}</span>
            <span className="sr-only">ខែបញ្ចប់</span>
            <input
              type="month"
              aria-label="ខែបញ្ចប់"
              value={endMonth}
              min={startMonth}
              max={currentMonth}
              onChange={(event) => setEndMonth(event.target.value)}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            />
          </label>
        </div>
      </header>

      <div className="sticky top-[60px] z-40 -mx-3 bg-gray-100/95 px-3 pb-2 pt-1 backdrop-blur-sm sm:-mx-4 sm:px-4">
        <section className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">
          <div className="mb-3 flex items-center gap-2">
            <FiPieChart className="text-teal-700" />
            <h2 className="font-bold text-slate-900">វិភាគចំណាយ</h2>
          </div>
          <div className="flex items-center gap-4">
            <div
              aria-label={`អាជីវកម្ម ${businessShare} ភាគរយ, ផ្ទាល់ខ្លួន ${personalShare} ភាគរយ`}
              className="relative grid h-20 w-20 shrink-0 place-items-center rounded-full"
              style={{
                background: combinedTotal > 0
                  ? `conic-gradient(#159b83 0% ${businessShare}%, #f17870 ${businessShare}% 100%)`
                  : "#e2e8f0",
              }}
            >
              <div className="grid h-14 w-14 place-content-center rounded-full bg-white text-center">
                <span className="text-sm font-bold text-slate-900">{businessShare}%</span>
                <span className="text-[9px] text-slate-500">អាជីវកម្ម</span>
              </div>
            </div>
            <div className="min-w-0 flex-1 space-y-2.5">
              <div>
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <span className="h-2 w-2 rounded-full bg-teal-600" />
                    អាជីវកម្ម
                  </span>
                  <strong className="text-slate-800">{businessShare}%</strong>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-teal-600" style={{ width: `${businessShare}%` }} />
                </div>
              </div>
              <div>
                <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5 text-slate-600">
                    <span className="h-2 w-2 rounded-full bg-rose-400" />
                    ផ្ទាល់ខ្លួន
                  </span>
                  <strong className="text-slate-800">{personalShare}%</strong>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-rose-400" style={{ width: `${personalShare}%` }} />
                </div>
              </div>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 pt-2 text-center">
            <div className="px-1">
              <p className="text-sm font-bold text-slate-900">{records.length}</p>
              <p className="text-[10px] text-slate-500">កំណត់ត្រា</p>
            </div>
            <div className="px-1">
              <p className="text-sm font-bold text-slate-900">${money(averageExpense)}</p>
              <p className="text-[10px] text-slate-500">មធ្យម / កំណត់ត្រា</p>
            </div>
            <div className="px-1">
              <p className="text-sm font-bold text-slate-900">${money(largestExpense)}</p>
              <p className="text-[10px] text-slate-500">ចំណាយខ្ពស់បំផុត</p>
            </div>
          </div>
        </section>
      </div>

      <section className="grid grid-cols-2 gap-3">
        <article className="rounded-2xl border border-teal-100 bg-white p-3 shadow-sm sm:p-4">
          <div className="flex items-center gap-2 text-teal-700">
            <FiBriefcase size={16} />
            <p className="text-xs font-medium text-slate-500">សរុបអាជីវកម្ម</p>
          </div>
          <p className="mt-1 text-xl font-bold text-slate-900">${money(businessTotal)}</p>
        </article>
        <article className="rounded-2xl border border-rose-100 bg-white p-3 shadow-sm sm:p-4">
          <div className="flex items-center gap-2 text-rose-600">
            <FiUser size={16} />
            <p className="text-xs font-medium text-slate-500">សរុបផ្ទាល់ខ្លួន</p>
          </div>
          <p className="mt-1 text-xl font-bold text-slate-900">${money(personalTotal)}</p>
        </article>
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FiFileText className="text-teal-700" />
            <h2 className="font-bold text-slate-900">ប្រវត្តិចំណាយ</h2>
          </div>
          <span className="text-xs text-slate-500">{filteredRecords.length} កំណត់ត្រា</span>
        </div>
        <div className="grid grid-cols-3 rounded-xl bg-slate-200/70 p-1" role="group" aria-label="ត្រងតាមប្រភេទ">
          {Object.entries(tabLabels).map(([tab, label]) => (
            <button
              key={tab}
              type="button"
              aria-pressed={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`min-h-11 rounded-lg px-1.5 py-2 text-sm font-semibold leading-normal transition-colors sm:text-base ${activeTab === tab
                  ? "bg-white text-teal-800 shadow-sm"
                  : "text-slate-600 active:bg-white/70"
                }`}
            >
              {label}
            </button>
          ))}
        </div>
        {deleteMutation.isError && (
          <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {errorText(deleteMutation.error)}
          </p>
        )}
        {reportQuery.isLoading ? (
          <div className="flex justify-center rounded-2xl bg-white py-10 text-teal-700">
            <FiLoader className="animate-spin" size={24} />
          </div>
        ) : reportQuery.isError ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <p>{errorText(reportQuery.error)}</p>
            <button
              type="button"
              onClick={() => reportQuery.refetch()}
              className="mt-2 min-h-10 font-semibold underline"
            >
              ព្យាយាមម្តងទៀត
            </button>
          </div>
        ) : filteredRecords.length ? (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            {filteredRecords.map((record) => (
              <li key={record.id} className="flex items-center gap-3 px-3 py-3 sm:px-4">
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${record.category === "PERSONAL"
                    ? "bg-rose-50 text-rose-600"
                    : "bg-teal-50 text-teal-700"
                  }`}>
                  {record.category === "PERSONAL" ? <FiUser size={18} /> : <FiBriefcase size={18} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-800">{record.description}</p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">
                    {new Date(`${record.date}T00:00:00`).toLocaleDateString("en-GB")}
                    {` · ${categoryLabel[record.category] || "ចំណាយ"}`}
                    {record.source === "PURCHASE" ? " · ទិញស្តុក" : ""}
                    {record.remark ? ` · ${record.remark}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <strong className="text-sm text-slate-900">${money(record.amount)}</strong>
                  {record.editable && (
                    <button
                      type="button"
                      aria-label={`លុប ${record.description}`}
                      disabled={deleteMutation.isPending}
                      onClick={() => {
                        if (window.confirm(`លុបកំណត់ត្រា «${record.description}»?`)) {
                          deleteMutation.mutate(record.sourceId);
                        }
                      }}
                      className="flex min-h-10 min-w-10 items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      <FiTrash2 size={16} />
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            មិនមានកំណត់ត្រា{activeTab === "ALL" ? "" : ` ${tabLabels[activeTab]}`}ក្នុងរយៈពេលនេះទេ។
          </div>
        )}
      </section>

      {activeTab === "PERSONAL" && (
        <button
          type="button"
          aria-label="បន្ថែមចំណាយផ្ទាល់ខ្លួន"
          onClick={() => {
            setFormError("");
            setShowAddForm(true);
          }}
          className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-teal-700 text-white shadow-lg shadow-teal-900/25 transition-transform active:scale-95"
        >
          <FiPlus size={27} />
        </button>
      )}

      {showAddForm && activeTab === "PERSONAL" && (
        <div
          className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/40 sm:items-center sm:p-4"
          onClick={() => !createMutation.isPending && setShowAddForm(false)}
        >
          <form
            onSubmit={submit}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-spending-title"
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90dvh] w-full space-y-3 overflow-y-auto rounded-t-2xl bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-xl sm:max-w-lg sm:rounded-2xl sm:pb-4"
          >
            <div className="flex items-center justify-between">
              <h2 id="add-spending-title" className="flex items-center gap-2 font-bold text-slate-800">
                <FiPlus className="text-teal-700" />
                បន្ថែមចំណាយផ្ទាល់ខ្លួន
              </h2>
              <button
                type="button"
                aria-label="បិទ"
                onClick={() => setShowAddForm(false)}
                disabled={createMutation.isPending}
                className="flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 disabled:opacity-50"
              >
              </button>
            </div>
            <label className="block text-xs font-medium text-slate-600">
              កាលបរិច្ឆេទ
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base text-slate-800"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600">
              បរិយាយសង្ខេប
              <input
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                maxLength={160}
                placeholder="ឧ.ចំណាយថ្ងៃនេះ"
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base text-slate-800"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600">
              ទឹកប្រាក់ ($)
              <NumericKeypadInput
                type="number"
                min="0.01"
                step="0.01"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="0.00"
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base text-slate-800"
              />
            </label>
            <label className="block text-xs font-medium text-slate-600">
              ចំណាំ (ជាជម្រើស)
              <input
                value={remark}
                onChange={(event) => setRemark(event.target.value)}
                maxLength={1000}
                className="mt-1 min-h-11 w-full rounded-xl border border-slate-300 px-3 text-base text-slate-800"
              />
            </label>
            {formError && (
              <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {formError}
              </p>
            )}
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-bold text-white active:bg-teal-800 disabled:opacity-60"
            >
              {createMutation.isPending ? <FiLoader className="animate-spin" /> : <FiPlus />}
              {createMutation.isPending ? "កំពុងរក្សាទុក..." : "រក្សាទុកចំណាយ"}
            </button>
          </form>
        </div>
      )}
    </section>
  );
}
