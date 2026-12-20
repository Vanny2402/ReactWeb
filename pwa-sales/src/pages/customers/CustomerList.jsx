import { useEffect, useState, useMemo, useRef, useLayoutEffect } from "react";
import {
  FiPlus,
  FiLoader,
  FiEdit,
  FiSearch,
  FiX,
  FiPhone,
  FiExternalLink,
  FiChevronRight,
  FiChevronDown,
  FiMapPin,
} from "react-icons/fi";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getAllCustomers } from "../../api/customerApi";
import { formatUsdKhrLine } from "../../utils/formatAmount";
import {
  getMessengerAppUrl,
  getMessengerProfileUrl,
  isMobileDevice,
} from "../../utils/messenger";

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

// Strip redundant "$85.94 ≈ " prefix so only "៛349,800" shows on the second line
function getKhrOnly(amount) {
  const formatted = formatUsdKhrLine(amount) || "";
  if (formatted.includes("≈")) {
    return formatted.split("≈").pop().trim();
  }
  return formatted;
}

function isUrl(value) {
  return typeof value === "string" && /^https?:\/\//i.test(value.trim());
}

function isFacebookUrl(value) {
  if (typeof value !== "string" || !value.trim()) return false;
  try {
    const url = new URL(
      /^https?:\/\//i.test(value.trim()) ? value.trim() : `https://${value.trim()}`
    );
    const host = url.hostname.toLowerCase();
    return ["facebook.com", "fb.com", "fb.me", "m.me", "messenger.com"].some(
      (domain) => host === domain || host.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

function normalizeCompany(value) {
  return typeof value === "string" ? value.trim() : "";
}

const COLLAPSED_CUSTOMER_GROUPS_KEY = "customer-list-collapsed-groups";

function readCollapsedGroups() {
  try {
    const saved = window.localStorage.getItem(COLLAPSED_CUSTOMER_GROUPS_KEY);
    const parsed = saved ? JSON.parse(saved) : [];
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

const FILTERS = [
  { key: "all", label: "ទាំងអស់" },
  { key: "owing", label: "មានបំណុល" },
  { key: "high", label: "ជំពាក់ច្រើន (≥$50)" },
  { key: "phone", label: "មានលេខទូរសព្ទ" },
];

const GROUP_COLORS = [
  { border: "border-indigo-400", header: "bg-indigo-50", count: "bg-indigo-100 text-indigo-700", chevron: "text-indigo-500" },
  { border: "border-sky-400", header: "bg-sky-50", count: "bg-sky-100 text-sky-700", chevron: "text-sky-500" },
  { border: "border-emerald-400", header: "bg-emerald-50", count: "bg-emerald-100 text-emerald-700", chevron: "text-emerald-500" },
  { border: "border-amber-400", header: "bg-amber-50", count: "bg-amber-100 text-amber-700", chevron: "text-amber-500" },
  { border: "border-rose-400", header: "bg-rose-50", count: "bg-rose-100 text-rose-700", chevron: "text-rose-500" },
  { border: "border-violet-400", header: "bg-violet-50", count: "bg-violet-100 text-violet-700", chevron: "text-violet-500" },
  { border: "border-cyan-400", header: "bg-cyan-50", count: "bg-cyan-100 text-cyan-700", chevron: "text-cyan-500" },
  { border: "border-orange-400", header: "bg-orange-50", count: "bg-orange-100 text-orange-700", chevron: "text-orange-500" },
];

function getGroupColor(key) {
  let hash = 0;
  for (let index = 0; index < key.length; index += 1) {
    hash = ((hash << 5) - hash + key.charCodeAt(index)) | 0;
  }
  return GROUP_COLORS[Math.abs(hash) % GROUP_COLORS.length];
}

export default function CustomerList() {
  const navigate = useNavigate();
  const location = useLocation();
  const listRestore = location.state?.listRestore;
  const pendingScrollY = useRef(
    typeof listRestore?.scrollY === "number" ? listRestore.scrollY : null
  );

  const [search, setSearch] = useState(() => listRestore?.search ?? "");
  const [filter, setFilter] = useState(() => listRestore?.filter ?? "all");
  const [collapsedGroups, setCollapsedGroups] = useState(readCollapsedGroups);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        COLLAPSED_CUSTOMER_GROUPS_KEY,
        JSON.stringify([...collapsedGroups])
      );
    } catch {
      // Accordion state remains usable for the current session if storage is unavailable.
    }
  }, [collapsedGroups]);

  const {
    data: customers = [],
    isLoading: loading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["customers"],
    queryFn: getAllCustomers,
    staleTime: Infinity,
    gcTime: Infinity,
  });

  useEffect(() => {
    if (!listRestore) return;
    navigate(".", { replace: true, state: null });
  }, [listRestore, navigate]);

  useLayoutEffect(() => {
    if (loading || pendingScrollY.current == null) return;
    const y = pendingScrollY.current;
    pendingScrollY.current = null;
    window.scrollTo(0, y);
  }, [loading, search, filter, customers, location.pathname]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      const debt = Number(c.totalDebt || 0);
      if (filter === "owing" && debt <= 0) return false;
      if (filter === "high" && debt < 50) return false;
      if (filter === "phone" && !c.phone?.trim()) return false;

      if (!q) return true;
      return (
        c.name?.toLowerCase().includes(q) ||
        c.company?.toLowerCase().includes(q) ||
        c.phone?.toLowerCase().includes(q) ||
        c.address?.toLowerCase().includes(q)
      );
    });
  }, [customers, search, filter]);

  const customerGroups = useMemo(() => {
    const groups = new Map();

    filteredCustomers.forEach((customer) => {
      const company = normalizeCompany(customer.company);
      const key = company ? `company:${company.toLowerCase()}` : "individual";
      const label = company || "អតិថិជនមិនកំណត់ក្រុម";
      if (!groups.has(key)) {
        groups.set(key, { key, label, customers: [] });
      }
      groups.get(key).customers.push(customer);
    });

    return [...groups.values()];
  }, [filteredCustomers]);

  const { sumDebt, owingCount } = useMemo(() => {
    let total = 0;
    let count = 0;
    for (const c of customers) {
      const debt = Number(c.totalDebt || 0);
      total += debt;
      if (debt > 0) count += 1;
    }
    return { sumDebt: total, owingCount: count };
  }, [customers]);

  const toggleGroup = (key) => {
    setCollapsedGroups((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const collapseAllGroups = () => {
    setCollapsedGroups(new Set(customerGroups.map((group) => group.key)));
  };

  const expandAllGroups = () => {
    setCollapsedGroups(new Set());
  };

  return (
    <div className="mx-auto mb-16 max-w-4xl px-3.5 py-4 pb-28 sm:px-6">
      {/* Search Bar */}
      <div className="relative mb-3">
        <FiSearch
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
          size={17}
        />
        <input
          className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pr-9 pl-10 text-sm text-slate-800 shadow-2xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          placeholder="ស្វែងរកឈ្មោះ ក្រុម ឬ លេខទូរសព្ទ..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button
            type="button"
            aria-label="សម្អាតការស្វែងរក"
            onClick={() => setSearch("")}
            className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          >
            <FiX size={16} />
          </button>
        )}
      </div>

      {/* Filter Chips */}
      <div className="-mx-3.5 mb-3.5 flex gap-2 overflow-x-auto px-3.5 pb-1 no-scrollbar sm:mx-0 sm:px-0">
        {FILTERS.map((item) => {
          const active = filter === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setFilter(item.key)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition active:scale-95 ${
                active
                  ? "bg-indigo-600 text-white shadow-2xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Total Receivable Summary Card */}
      <div className="mb-4 rounded-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-500 p-4 text-white shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-medium text-indigo-100">
              ប្រាក់ត្រូវទទួលសរុប
            </p>
            <p className="mt-0.5 text-2xl font-bold tracking-tight tabular-nums sm:text-3xl">
              {usdFormatter.format(sumDebt || 0)}
            </p>
            <p className="mt-0.5 text-xs font-medium text-indigo-100 tabular-nums">
              ≈ {getKhrOnly(sumDebt)}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold backdrop-blur-xs tabular-nums">
            {owingCount} នាក់ជំពាក់
          </span>
        </div>
      </div>

      {customerGroups.length > 0 && (
        <div className="mb-2 flex justify-end gap-1.5">
          <button
            type="button"
            onClick={collapseAllGroups}
            className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-700"
          >
            បង្រួមទាំងអស់
          </button>
          <span className="my-1 border-l border-slate-300" aria-hidden="true" />
          <button
            type="button"
            onClick={expandAllGroups}
            className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 transition hover:bg-slate-200/70 hover:text-slate-700"
          >
            ពង្រីកទាំងអស់
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12 text-sm font-medium text-slate-600">
          <FiLoader className="mr-2 animate-spin text-indigo-600" size={24} />
          កំពុងផ្ទុក...
        </div>
      ) : isError && customers.length === 0 ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50/70 px-4 py-6 text-center text-sm text-rose-600"
        >
          <p className="font-medium">មិនអាចទាញបញ្ជីអតិថិជនបានទេ!</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-2xs transition hover:bg-blue-700"
          >
            ព្យាយាមម្តងទៀត
          </button>
        </div>
      ) : (
        <>
          {isError && (
            <p
              role="alert"
              className="mb-3 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-center text-xs font-medium text-rose-600 sm:text-sm"
            >
              មិនអាចធ្វើបច្ចុប្បន្នភាពបានទេ។ កំពុងបង្ហាញទិន្នន័យដែលបានរក្សាទុក។
            </p>
          )}

          {filteredCustomers.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              មិនមានអតិថិជនត្រូវនឹងការស្វែងរកទេ
            </div>
          ) : (
            <div className="space-y-4">
              {customerGroups.map((group) => {
                const isExpanded = !collapsedGroups.has(group.key);
                const sectionId = `customer-group-${group.key.replace(/[^a-z0-9]/gi, "-")}`;
                const groupColor = getGroupColor(group.key);

                return (
                  <section
                    key={group.key}
                    className={`overflow-hidden rounded-2xl border-l-4 ${groupColor.border} pl-1`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleGroup(group.key)}
                      aria-expanded={isExpanded}
                      aria-controls={sectionId}
                      className={`mb-2 flex w-full items-center gap-2 rounded-xl px-2 py-1.5 text-left transition ${groupColor.header} hover:brightness-[0.98] active:brightness-[0.96]`}
                    >
                      {isExpanded ? (
                        <FiChevronDown size={16} className={`shrink-0 ${groupColor.chevron}`} />
                      ) : (
                        <FiChevronRight size={16} className={`shrink-0 ${groupColor.chevron}`} />
                      )}
                      <h2 className="min-w-0 flex-1 truncate text-xs font-bold uppercase tracking-wide text-slate-600">
                        {group.label}
                      </h2>
                      <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${groupColor.count}`}>
                        {group.customers.length}
                      </span>
                    </button>
                    {isExpanded && (
                      <div id={sectionId} className="space-y-2.5">
                    {group.customers.map((c) => {
                const debt = Number(c.totalDebt || 0);
                const hasDebt = debt > 0;
                const addressIsUrl = isUrl(c.address);
                const isFacebookAddress = isFacebookUrl(c.address);
                const messengerUrl = isMobileDevice()
                  ? getMessengerAppUrl(c)
                  : getMessengerProfileUrl(c);

                return (
                  <div
                    key={c.id}
                    onClick={() =>
                      navigate(`/customers/${c.id}`, {
                        state: {
                          customer: c,
                          listRestore: {
                            search,
                            filter,
                            scrollY: window.scrollY,
                          },
                        },
                      })
                    }
                    className="group flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs transition active:scale-[0.99] active:bg-slate-50 sm:p-4 sm:hover:border-indigo-200 sm:hover:shadow-sm"
                  >
                    {/* Left: Name + Quick Contact Pills */}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px] font-bold text-slate-900 sm:text-base">
                        {c.name}
                      </p>

                      {(c.phone || c.address) && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {c.phone && (
                            <a
                              href={`tel:${c.phone.replace(/\s+/g, "")}`}
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 tabular-nums transition hover:bg-indigo-50 hover:text-indigo-700"
                            >
                              <FiPhone size={11} />
                              {c.phone}
                            </a>
                          )}

                          {c.address && messengerUrl ? (
                            <a
                              href={messengerUrl}
                              target={isMobileDevice() ? undefined : "_blank"}
                              rel={
                                isMobileDevice()
                                  ? undefined
                                  : "noopener noreferrer"
                              }
                              title="បើក Messenger"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 transition hover:bg-blue-100"
                            >
                              <FiExternalLink size={11} />
                              Facebook
                            </a>
                          ) : c.address && addressIsUrl && !isFacebookAddress ? (
                            <a
                              href={c.address}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 transition hover:bg-slate-200"
                            >
                              <FiExternalLink size={11} />
                              តំណភ្ជាប់
                            </a>
                          ) : c.address && isFacebookAddress ? (
                            <span
                              title="មិនមានតំណ Messenger ត្រឹមត្រូវ"
                              className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-slate-400"
                            >
                              <FiExternalLink size={11} />
                              Facebook
                            </span>
                          ) : (
                            c.address && (
                              <span className="inline-flex max-w-full items-center gap-1 truncate rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                                <FiMapPin size={11} className="shrink-0" />
                                <span className="truncate">{c.address}</span>
                              </span>
                            )
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right: Debt + Edit + Details Chevron */}
                    <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
                      <div className="flex flex-col items-end tabular-nums">
                        <p
                          className={`text-[15px] font-bold leading-tight sm:text-base ${
                            hasDebt ? "text-rose-600" : "text-emerald-600"
                          }`}
                        >
                          {usdFormatter.format(debt)}
                        </p>
                        <p
                          className={`mt-0.5 text-[11px] font-medium sm:text-xs ${
                            hasDebt ? "text-rose-500/90" : "text-emerald-600/90"
                          }`}
                        >
                          {getKhrOnly(debt)}
                        </p>
                      </div>

                      <button
                        type="button"
                        aria-label={`កែសម្រួល ${c.name}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/customers/edit/${c.id}`);
                        }}
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-400 transition hover:bg-blue-50 hover:text-blue-600 active:scale-95"
                      >
                        <FiEdit size={17} />
                      </button>

                      <FiChevronRight
                        size={16}
                        className="hidden text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-400 sm:block"
                      />
                    </div>
                  </div>
                );
                    })}
                  </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* Floating Add Button */}
      <button
        type="button"
        aria-label="បន្ថែមអតិថិជន"
        onClick={() => navigate("/customers/add")}
        className="fixed right-4 bottom-20 z-20 rounded-full bg-blue-600 p-4 text-white shadow-lg transition hover:bg-blue-700 active:scale-95 sm:right-5"
      >
        <FiPlus size={24} />
      </button>
    </div>
  );
}