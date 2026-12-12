import { useEffect, useState, useMemo, useRef, useLayoutEffect } from "react";
import { FiPlus, FiLoader, FiEdit } from "react-icons/fi";
import { useNavigate, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { getAllCustomers } from "../../api/customerApi";
import { formatKHR, khrFromUsd } from "../../utils/formatAmount";

const usdFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export default function CustomerList() {
  const navigate = useNavigate();
  const location = useLocation();
  const listRestore = location.state?.listRestore;
  const pendingScrollY = useRef(
    typeof listRestore?.scrollY === "number" ? listRestore.scrollY : null
  );

  const [search, setSearch] = useState(() => listRestore?.search ?? "");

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
  }, [loading, search, customers, location.pathname]);

  const filteredCustomers = useMemo(() => {
    const q = search.toLowerCase();
    return customers.filter((c) =>
      c.name?.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const sumDebt = useMemo(
    () => customers.reduce((s, c) => s + Number(c.totalDebt || 0), 0),
    [customers]
  );

  return (
    <div className="mx-auto mb-16 max-w-4xl px-3 py-4 pb-24 sm:px-6">
      <input
        className="mb-4 w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 shadow-2xs transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
        placeholder="ស្វែងរក..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="mb-4">
        <div className="rounded-2xl bg-gradient-to-r from-indigo-500 to-purple-500 p-3.5 text-white shadow-sm sm:p-4">
          <p className="text-sm font-bold tabular-nums sm:text-base">
            ប្រាក់ត្រូវទទួលសរុប: {usdFormatter.format(sumDebt || 0)}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-10 text-sm font-medium text-slate-600">
          <FiLoader className="mr-2 animate-spin text-indigo-600" size={26} />
          កំពុងផ្ទុក...
        </div>
      ) : isError && customers.length === 0 ? (
        <div
          role="alert"
          className="rounded-2xl border border-rose-200 bg-rose-50/70 py-6 px-4 text-center text-sm text-rose-600"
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
          <div className="space-y-3">
            {filteredCustomers.map((c) => (
              <div
                key={c.id}
                onClick={() =>
                  navigate(`/customers/${c.id}`, {
                    state: {
                      customer: c,
                      listRestore: {
                        search,
                        scrollY: window.scrollY,
                      },
                    },
                  })
                }
                className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-2xs transition hover:border-indigo-200 hover:bg-slate-50/50 hover:shadow-sm sm:p-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900 sm:text-base">
                    {c.name}
                  </p>
                  {c.phone && (
                    <p className="mt-0.5 truncate text-xs text-slate-500 tabular-nums sm:text-sm">
                      {c.phone}
                    </p>
                  )}
                  {c.address && (
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-400 sm:text-sm">
                      {c.address}
                    </p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
                  <div className="flex flex-col items-end gap-0.5 tabular-nums">
                    <p
                      className={`text-sm font-bold sm:text-base ${
                        c.totalDebt > 0 ? "text-red-600" : "text-green-600"
                      }`}
                    >
                      {usdFormatter.format(c.totalDebt || 0)}
                    </p>
                    <p
                      className={`text-xs font-semibold ${
                        c.totalDebt > 0 ? "text-red-500" : "text-green-600"
                      }`}
                    >
                      ៛{formatKHR(khrFromUsd(c.totalDebt))}
                    </p>
                  </div>

                  <button
                    type="button"
                    aria-label={`កែសម្រួល ${c.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/customers/edit/${c.id}`);
                    }}
                    className="shrink-0 rounded-lg p-1.5 text-blue-600 transition hover:bg-blue-50 hover:text-blue-800"
                  >
                    <FiEdit size={19} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <button
        type="button"
        aria-label="បន្ថែមអតិថិជន"
        onClick={() => navigate("/customers/add")}
        className="fixed right-5 bottom-20 z-20 rounded-full bg-blue-600 p-4 text-white shadow-lg transition hover:bg-blue-700 active:scale-95"
      >
        <FiPlus size={24} />
      </button>
    </div>
  );
}