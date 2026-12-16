import {
  FiEdit2,
  FiMessageCircle,
  FiPhone,
} from "react-icons/fi";
import { formatKHR, khrFromUsd } from "../../../utils/formatAmount";
import { isMobileDevice } from "../../../utils/messenger";

const money = (value) => Number(value || 0).toFixed(2);

export default function CustomerProfileCard({
  customer,
  listRestore,
  navigate,
  messengerUrl,
  activeTab,
  onTabChange,
}) {
  return (
    <div className="sticky top-[60px] z-40 -mx-4 space-y-3 border-b border-gray-100 bg-gray-50/95 px-3 pb-3 pt-3 backdrop-blur-xs sm:px-4">

      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-800 via-indigo-700 to-violet-700 p-3.5 text-white shadow-md shadow-indigo-900/15">
        <div className="flex items-start gap-3">
          <div className="flex shrink-0 items-center justify-center text-lg font-bold tracking-wide text-white">
<button
  type="button"
  onClick={() => window.history.back()}
  aria-label="Go back"
  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white transition hover:bg-white/25 active:scale-95"
>
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={2}
    strokeLinecap="round"
    strokeLinejoin="round"
    className="h-4 w-4"
  >
    <path d="M19 12H5" />
    <path d="M12 19l-7-7 7-7" />
  </svg>
</button>
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="break-words text-xs font-bold leading-snug text-white sm:text-sm">
                  {customer?.name}
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-indigo-100">
                  <FiPhone size={12} />
                  <span className="break-all">{customer?.phone || "មិនមានលេខទូរស័ព្ទ"}</span>
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <button
                  type="button"
                  onClick={() => navigate(`/customers/edit/${customer?.id}`, { state: { customer } })}
                  aria-label={`កែសម្រួល ${customer?.name || "អតិថិជន"}`}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <FiEdit2 size={16} />
                </button>
                {customer && messengerUrl ? (
                  <a
                    href={messengerUrl}
                    target={isMobileDevice() ? undefined : "_blank"}
                    rel={isMobileDevice() ? undefined : "noreferrer"}
                    aria-label="បើក Messenger"
                    title="បើក Messenger"
                    className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm transition-colors hover:bg-indigo-50"
                  >
                    <img
                      src="https://upload.wikimedia.org/wikipedia/commons/b/be/Facebook_Messenger_logo_2020.svg"
                      alt="Messenger"
                      className="h-6 w-6 object-contain"
                    />
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    aria-label="បើក Messenger"
                    title="បើក Messenger"
                    className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm opacity-60"
                  >
                    <img
                      src="https://upload.wikimedia.org/wikipedia/commons/b/be/Facebook_Messenger_logo_2020.svg"
                      alt="Messenger"
                      className="h-6 w-6 object-contain"
                    />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-end justify-between gap-3 border-t border-white/20">
          <div>
            <p className="text-[11px] font-medium text-indigo-100">បំណុលនៅសល់</p>
            <p className="mt-0.5 text-md font-bold tracking-tight tabular-nums">
              ${money(customer?.totalDebt)}
            </p>
          </div>
          <p className="text-right text-sm font-semibold text-indigo-100 tabular-nums">
            ៛{formatKHR(khrFromUsd(customer?.totalDebt))}
          </p>
        </div>
      </section>

      <div className="flex rounded-xl bg-gray-100">
        {[
          { id: "payment", label: "ការបង់ប្រាក់" },
          { id: "sale", label: "ការលក់" },
          { id: "pending", label: "លក់ព្រាង" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            aria-pressed={activeTab === tab.id}
            onClick={() => onTabChange(tab.id)}
            className={`min-h-3 flex-1 rounded-lg px-2 text-md font-semibold leading-normal transition-all md:text-base ${activeTab === tab.id
                ? "bg-white text-indigo-600 shadow-xs"
                : "text-gray-500 hover:text-gray-700"
              }`}
          >
            {tab.label}
          </button>
        ))}
      </div>
    </div>
  );
}
