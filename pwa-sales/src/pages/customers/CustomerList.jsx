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
    return customers.filter(c =>
      c.name?.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const sumDebt = useMemo(
    () => customers.reduce((s, c) => s + Number(c.totalDebt || 0), 0),
    [customers]
  );

  return (
    <div className="p-4 mb-16">
      <input
        className="w-full border rounded-xl px-4 py-2 mb-4"
        placeholder="ស្វែងរក..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      <div className="mb-4">
        <div className="rounded-2xl p-3 text-white bg-gradient-to-r from-indigo-500 to-purple-500 shadow">
          <p className="font-bold">
            ប្រាក់ត្រូវទទួលសរុប: {usdFormatter.format(sumDebt || 0)}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-10 text-gray-600">
          <FiLoader className="animate-spin mr-2" size={26} />
          កំពុងផ្ទុក...
        </div>
      ) : isError && customers.length === 0 ? (
        <div role="alert" className="py-6 text-center text-red-600">
          <p>មិនអាចទាញបញ្ជីអតិថិជនបានទេ!</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-2 rounded bg-blue-600 px-4 py-2 text-white"
          >
            ព្យាយាមម្តងទៀត
          </button>
        </div>
      ) : (
        <>
          {isError && (
            <p role="alert" className="mb-3 text-center text-sm text-red-600">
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
                className="flex justify-between items-center bg-white p-4 rounded-xl shadow hover:shadow-md cursor-pointer"
              >
                <div>
                  <p className="font-semibold">{c.name}</p>
                  <p className="text-sm text-gray-500">{c.phone}</p>
                  <p className="text-sm text-gray-400">{c.address}</p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex flex-col items-end gap-0.5">
                    <p
                      className={`font-bold ${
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

                  <FiEdit
                    size={20}
                    className="text-blue-600 hover:text-blue-800 shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigate(`/customers/edit/${c.id}`);
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      <button
        onClick={() => navigate("/customers/add")}
        className="fixed bottom-20 right-5 bg-blue-600 text-white p-4 rounded-full shadow-lg"
      >
        <FiPlus size={24} />
      </button>
    </div>
  );
}
