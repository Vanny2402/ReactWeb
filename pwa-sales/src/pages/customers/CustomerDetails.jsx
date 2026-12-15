import { useMemo, useState } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiCheckCircle,
  FiLoader,
  FiMessageCircle,
  FiTrash2,
} from "react-icons/fi";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import customerApi from "../../api/customerApi";
import saleDraftApi from "../../api/saleDraftApi";
import { getAllProducts } from "../../api/productApi";
import { formatUsdKhrLine } from "../../utils/formatAmount";

const money = (value) => Number(value || 0).toFixed(2);
const EMPTY_PRODUCTS = Object.freeze([]);

function formatReminderDate(value) {
  if (!value) return "មិនមាន";
  return new Date(value).toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "2-digit",
  });
}

function buildDebtReminder(reminder) {
  let debtLeft = Math.max(0, Number(reminder.totalDebt || 0));
  const lines = [
    `អតិថិជន: ${reminder.customerName}`,
    `បំណុលសរុប: $${money(reminder.totalDebt)}`,
  ];
  lines.push(
    reminder.lastPaymentDate
      ? `បង់ចុងក្រោយ: ${formatReminderDate(reminder.lastPaymentDate)} $${money(reminder.lastPaymentAmount)}`
      : "បង់ចុងក្រោយ: មិនមាន"
  );

  const sale = reminder.latestUnpaidSale;
  if (sale && debtLeft > 0) {
    const saleDebt = Math.max(
      0,
      Number(sale.debt || 0)
    );
    lines.push(`\n${formatReminderDate(sale.createdAt)} (លក់ #${sale.id}):`);
    for (const item of sale.items || []) {
      const name = item.productName || item.product?.name || "ផលិតផល";
      lines.push(
        `- ${name} ${item.qty}x$${money(item.price)}=$${money(item.lineTotal)}`
      );
    }
    debtLeft = Math.max(0, debtLeft - saleDebt);
  }
  if (debtLeft > 0) {
    lines.push(`\nជំពាក់លើកមុន: $${money(debtLeft)}`);
  }
  return lines.join("\n");
}

function getMessengerUrl(customer) {
  const identity = String(customer.address || "").trim();
  if (identity) {
    try {
      const url = new URL(identity);
      const host = url.hostname.toLowerCase();
      const isFacebook =
        host === "fb.com" ||
        host.endsWith(".fb.com") ||
        host === "facebook.com" ||
        host.endsWith(".facebook.com");
      if (host === "m.me" || host.endsWith(".m.me")) return url.href;
      if (isFacebook) {
        const profileId = url.searchParams.get("id");
        if (profileId) return `https://m.me/${encodeURIComponent(profileId)}`;
        const username = url.pathname.split("/").filter(Boolean)[0];
        if (username && username !== "messages") {
          return `https://m.me/${encodeURIComponent(username)}`;
        }
        return url.href;
      }
      return url.href;
    } catch {
      return `https://www.facebook.com/messages/search?q=${encodeURIComponent(identity)}`;
    }
  }
  return `https://www.facebook.com/messages/search?q=${encodeURIComponent(customer.name || "")}`;
}

export default function CustomerDetails() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { id } = useParams();
  const location = useLocation();

  const navState = location.state;
  const customerFromNav =
    navState?.customer != null && typeof navState.customer === "object"
      ? navState.customer
      : navState?.id != null
        ? navState
        : undefined;
  const listRestore =
    navState?.customer != null && typeof navState.customer === "object"
      ? navState.listRestore
      : undefined;

  const [activeTab, setActiveTab] = useState("payment");
  const [draftForm, setDraftForm] = useState({ productId: "", qty: "", price: "" });
  const [draftProductSearch, setDraftProductSearch] = useState("");
  const [draftItems, setDraftItems] = useState([]);
  const [draftRemark, setDraftRemark] = useState("");
  const [draftFormError, setDraftFormError] = useState("");
  const [reminderText, setReminderText] = useState("");
  const [reminderStatus, setReminderStatus] = useState("");

  /* ================= QUERIES ================= */
  const customerQuery = useQuery({
    queryKey: ["customer", id],
    queryFn: () => customerApi.getCustomerById(id),
    enabled: !!id,
    initialData: customerFromNav,
    staleTime: 60_000,
  });

  const paymentsQuery = useInfiniteQuery({
    queryKey: ["customer-payments", id],
    queryFn: ({ pageParam }) =>
      customerApi.getPaymentHistoryByCustomerId(id, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.last ? undefined : lastPage.number + 1,
    enabled: !!id && activeTab === "payment",
    staleTime: 60_000,
  });

  const salesQuery = useInfiniteQuery({
    queryKey: ["customer-sales", id],
    queryFn: ({ pageParam }) =>
      customerApi.getSaleHistoryByCustomerId(id, pageParam),
    initialPageParam: 0,
    getNextPageParam: (lastPage) =>
      lastPage.last ? undefined : lastPage.number + 1,
    enabled: !!id && activeTab === "sale",
    staleTime: 60_000,
  });

  const customer = customerQuery.data;
  const reminderQuery = useQuery({
    queryKey: ["customer-debt-reminder", id],
    queryFn: () => customerApi.getDebtReminderByCustomerId(id),
    enabled: false,
    staleTime: 30_000,
    retry: false,
  });
  const draftsQuery = useQuery({
    queryKey: ["sale-drafts", id],
    queryFn: () => saleDraftApi.getCustomerSaleDrafts(id),
    enabled: !!id && activeTab === "pending",
  });
  const productsQuery = useQuery({
    queryKey: ["products"],
    queryFn: getAllProducts,
    enabled: activeTab === "pending",
  });
  const createDraftMutation = useMutation({
    mutationFn: saleDraftApi.createSaleDraft,
    onSuccess: async () => {
      setDraftItems([]);
      setDraftRemark("");
      setDraftForm({ productId: "", qty: "", price: "" });
      setDraftFormError("");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["sale-drafts", id] }),
        queryClient.invalidateQueries({ queryKey: ["sale-draft-pending-purchase"] }),
      ]);
    },
    onError: (error) => {
      console.error("Could not save sale draft", error);
      setDraftFormError(
        error.response?.data?.message || "មិនអាចរក្សាទុកការលក់ព្រាងបានទេ។"
      );
    },
  });
  const convertDraftMutation = useMutation({
    mutationFn: saleDraftApi.convertSaleDraft,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["sale-drafts", id] }),
        queryClient.invalidateQueries({ queryKey: ["sale-draft-pending-purchase"] }),
        queryClient.invalidateQueries({ queryKey: ["customer-sales", id] }),
        queryClient.invalidateQueries({ queryKey: ["customer-debt-reminder", id] }),
        queryClient.invalidateQueries({ queryKey: ["customer", id] }),
        queryClient.invalidateQueries({ queryKey: ["customers"] }),
        queryClient.invalidateQueries({ queryKey: ["products"] }),
        queryClient.invalidateQueries({ queryKey: ["sales"] }),
      ]);
    },
    onError: (error) => {
      console.error("Could not convert sale draft", error);
    },
  });
  const deleteDraftMutation = useMutation({
    mutationFn: saleDraftApi.deleteSaleDraft,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["sale-drafts", id] }),
        queryClient.invalidateQueries({ queryKey: ["sale-draft-pending-purchase"] }),
      ]);
    },
    onError: (error) => {
      console.error("Could not delete sale draft", error);
      setDraftFormError("មិនអាចលុបការលក់ព្រាងបានទេ។");
    },
  });
  const activeHistoryLoading =
    activeTab === "payment"
      ? paymentsQuery.isLoading
      : activeTab === "sale"
        ? salesQuery.isLoading
        : false;
  const activeHistoryQuery =
    activeTab === "payment" ? paymentsQuery : salesQuery;
  const historyErrorStatus = activeHistoryQuery.error?.response?.status;
  const historyErrorMessage =
    activeHistoryQuery.error?.response?.data?.message ||
    activeHistoryQuery.error?.response?.data?.error;

  /* ================= MEMO DATA ================= */
  const customerPayments = useMemo(() => {
    return paymentsQuery.data?.pages.flatMap((page) => page.content) ?? [];
  }, [paymentsQuery.data]);

  const customerSales = useMemo(() => {
    return salesQuery.data?.pages.flatMap((page) => page.content) ?? [];
  }, [salesQuery.data]);

  const formatAmount = (val) => Number(val || 0).toFixed(2);
  const historyCount = activeHistoryQuery.data?.pages[0]?.totalElements ?? 0;
  const loadedHistoryCount =
    activeTab === "payment" ? customerPayments.length : customerSales.length;
  const products = productsQuery.data ?? EMPTY_PRODUCTS;
  const filteredDraftProducts = useMemo(() => {
    const query = draftProductSearch.trim().toLowerCase();
    if (!query) return [];
    return products.filter((product) =>
      product.name.toLowerCase().includes(query) ||
      String(product.alternativeNames || "")
        .split(",")
        .some((name) => name.trim().toLowerCase().includes(query))
    );
  }, [draftProductSearch, products]);
  const draftTotal = draftItems.reduce(
    (total, item) => total + Number(item.qty) * Number(item.price),
    0
  );

  const addDraftItem = () => {
    const product = products.find((item) => Number(item.id) === Number(draftForm.productId));
    const quantity = Number(draftForm.qty);
    const price = Number(draftForm.price);
    if (!product || draftForm.price.trim() === "" ||
      !Number.isFinite(quantity) || quantity <= 0 ||
      !Number.isFinite(price) || price < 0) {
      setDraftFormError("សូមជ្រើសរើសផលិតផល ហើយបញ្ចូលចំនួន និងតម្លៃត្រឹមត្រូវ។");
      return;
    }

    setDraftItems((current) => [
      ...current,
      {
        product: { id: product.id, name: product.name },
        qty: quantity,
        price,
        lineTotal: quantity * price,
      },
    ]);
    setDraftForm((current) => ({ ...current, qty: "" }));
    setDraftFormError("");
  };

  const saveSaleDraft = () => {
    if (draftItems.length === 0) {
      setDraftFormError("សូមបន្ថែមផលិតផលយ៉ាងហោចណាស់មួយ។");
      return;
    }
    createDraftMutation.mutate({
      customerId: Number(id),
      remark: draftRemark.trim(),
      items: draftItems.map((item) => ({
        productId: item.product.id,
        qty: item.qty,
        price: item.price,
      })),
    });
  };

  const retryReminderHistory = async () => {
    setReminderStatus("កំពុងទាញយកប្រវត្តិបំណុល និងការបង់ប្រាក់...");
    const result = await reminderQuery.refetch();
    if (result.isError) {
      console.error("Could not reload debt reminder data", result.error);
      setReminderStatus("មិនអាចទាញយកប្រវត្តិបំណុលបានទេ។ ពិនិត្យការភ្ជាប់ទៅម៉ាស៊ីនមេ រួចសាកល្បងម្តងទៀត។");
      return;
    }

    setReminderStatus("បានផ្ទុកប្រវត្តិរួចហើយ។ ចុច «រំលឹកតាម Messenger» ម្តងទៀតដើម្បីបន្ត។");
  };

  const sendReminder = async () => {
    if (!customer) return;
    window.open(getMessengerUrl(customer), "_blank", "noopener,noreferrer");

    let reminder = reminderQuery.data;
    const isReminderFresh =
      reminder &&
      !reminderQuery.isError &&
      Date.now() - reminderQuery.dataUpdatedAt < 30_000;
    if (!isReminderFresh) {
      setReminderStatus("កំពុងរៀបចំព័ត៌មានបំណុល...");
      const result = await reminderQuery.refetch();
      if (result.isError || !result.data) {
        console.error("Could not load debt reminder data", result.error);
        setReminderStatus("មិនអាចទាញយកប្រវត្តិបំណុលបានទេ។ ពិនិត្យការតភ្ជាប់ទៅម៉ាស៊ីនមេ ហើយចុចសាកល្បងម្តងទៀត។");
        return;
      }
      reminder = result.data;
    }

    const message = buildDebtReminder(reminder);
    setReminderText(message);
    setReminderStatus("");
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is unavailable");
      }
      await navigator.clipboard.writeText(message);
      setReminderStatus("បានចម្លងសាររំលឹក។ សូម Paste ទៅក្នុង Messenger។");
    } catch (error) {
      console.error("Could not copy debt reminder", error);
      setReminderStatus("មិនអាចចម្លងសារបានទេ។ អ្នកអាចចម្លងអត្ថបទខាងក្រោមដោយដៃ។");
    }
  };

  /* ================= UI ================= */
  if (customerQuery.isLoading && !customer) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50 text-sm font-medium text-gray-500">
        <FiLoader className="mr-2 animate-spin text-indigo-600" size={20} />
        កំពុងផ្ទុក...
      </div>
    );
  }

  if (customerQuery.isError && !customer) {
    return (
      <div className="mx-auto mt-8 max-w-md rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <p>មិនអាចផ្ទុកព័ត៌មានអតិថិជនបានទេ។</p>
        <button
          type="button"
          onClick={() => customerQuery.refetch()}
          className="mt-2 font-semibold underline"
        >
          ព្យាយាមម្តងទៀត
        </button>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen justify-center bg-gray-50 pb-24 pt-0">
      <div className="w-full max-w-md overflow-x-clip rounded-xl bg-white shadow-sm">
        <div className="space-y-4 p-4">
          {/* ================= STICKY HEADER & TABS ================= */}
          <div className="sticky top-14 z-30 -mx-4 space-y-3 border-b border-gray-100 bg-white/95 px-4 pb-3 pt-3 backdrop-blur-xs">
            <div className="rounded-xl bg-gradient-to-br from-indigo-700 via-indigo-600 to-blue-600 p-3 text-white shadow-sm">
              <div className="flex items-start gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    listRestore
                      ? navigate("/customers", { state: { listRestore } })
                      : navigate(-1)
                  }
                  aria-label="ត្រឡប់ក្រោយ"
                  title="ត្រឡប់ក្រោយ"
                  className="-ml-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 transition-colors hover:bg-white/20 active:scale-95 active:bg-white/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80"
                >
                  <FiArrowLeft size={20} />
                </button>

                <div className="min-w-0 flex-1">
                  <h1 className="break-words text-base font-bold leading-normal tracking-tight text-white">
                    {customer?.name}
                  </h1>
                  <p className="mt-0.5 break-words text-xs font-medium leading-normal text-indigo-100">
                    លេខទូរស័ព្ទ : {customer?.phone || "∅​ មិនមាន"}
                  </p>

                <div className="mt-1 flex items-center justify-between rounded-lg bg-white/12 py-1.5 backdrop-blur-xs">
                <span className="rounded-md bg-orange-100 px-2 py-0.5 text-right text-xs font-bold leading-normal text-orange-700 shadow-2xs">
                  ទឹកប្រាក់ត្រូវបង់: {formatUsdKhrLine(customer?.totalDebt)}
                </span>
              </div>
                    <button
                      type="button"
                      onClick={sendReminder}
                      disabled={!customer || reminderQuery.isFetching}
                      className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-indigo-700 shadow-sm disabled:opacity-60"
                    >
                      {reminderQuery.isFetching ? (
                        <FiLoader className="animate-spin" size={14} />
                      ) : (
                        <FiMessageCircle size={14} />
                      )}
                      រំលឹកតាម Messenger
                    </button>
                </div>
                
              </div>

            </div>

            {/* ================= TABS ================= */}
            <div className="flex rounded-xl bg-gray-100 p-1">
              {[
                { id: "payment", label: "ការបង់ប្រាក់" },
                { id: "sale", label: "ការលក់" },
                { id: "pending", label: "លក់ព្រាង" },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`flex-1 rounded-lg py-2 text-sm font-semibold transition-all ${activeTab === t.id
                      ? "bg-white text-indigo-600 shadow-xs"
                      : "text-gray-500 hover:text-gray-700"
                    }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {customerQuery.isError && customer && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <p>មិនអាចធ្វើបច្ចុប្បន្នភាពព័ត៌មានអតិថិជនបានទេ។ កំពុងបង្ហាញព័ត៌មានដែលបានផ្ទុកពីមុន។</p>
              <button
                type="button"
                onClick={() => customerQuery.refetch()}
                className="mt-1 font-semibold underline"
              >
                ព្យាយាមម្តងទៀត
              </button>
            </div>
          )}

          {reminderStatus && (
            <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800">
              <p role="status">{reminderStatus}</p>
              {reminderQuery.isError && (
                <button
                  type="button"
                  onClick={retryReminderHistory}
                  disabled={reminderQuery.isFetching}
                  className="rounded-lg bg-blue-100 px-3 py-1.5 font-semibold text-blue-900 disabled:opacity-60"
                >
                  {reminderQuery.isFetching
                    ? "កំពុងព្យាយាមម្តងទៀត..."
                    : "សាកល្បងទាញយកម្តងទៀត"}
                </button>
              )}
              {reminderText && (
                <textarea
                  readOnly
                  value={reminderText}
                  aria-label="អត្ថបទរំលឹកបំណុល"
                  onFocus={(event) => event.target.select()}
                  className="min-h-32 w-full rounded-lg border border-blue-200 bg-white p-2 text-slate-800"
                />
              )}
            </div>
          )}

          {/* ================= LOADING ================= */}
          {activeTab !== "pending" && activeHistoryLoading && (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-sm text-gray-500">
              <FiLoader className="animate-spin text-indigo-600" size={22} />
              <p>កំពុងផ្ទុក...</p>
            </div>
          )}

          {/* ================= ERROR ================= */}
          {activeTab !== "pending" &&
            !activeHistoryLoading &&
            activeHistoryQuery.isError && (
              <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm text-red-700">
                <p>មិនអាចផ្ទុកប្រវត្តិបានទេ</p>
                {historyErrorStatus && (
                  <p className="mt-1 text-xs">HTTP {historyErrorStatus}</p>
                )}
                {historyErrorMessage && (
                  <p className="mt-1 break-words text-xs">{historyErrorMessage}</p>
                )}
                <button
                  type="button"
                  onClick={() => activeHistoryQuery.refetch()}
                  className="mt-2 inline-block rounded-lg bg-red-100 px-3 py-1 text-xs font-semibold text-red-800 transition-colors hover:bg-red-200"
                >
                  ព្យាយាមម្តងទៀត
                </button>
              </div>
            )}

          {/* ================= EMPTY STATE ================= */}
          {activeTab !== "pending" &&
            !activeHistoryLoading &&
            (!activeHistoryQuery.isError || activeHistoryQuery.data) &&
            loadedHistoryCount === 0 && (
              <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50/70 px-4 py-10 text-center text-sm text-gray-500">
                {activeTab === "payment"
                  ? "មិនទាន់មានប្រវត្តិការបង់ប្រាក់ទេ"
                  : "មិនទាន់មានប្រវត្តិការលក់ទេ"}
              </div>
            )}

          {/* ================= PAYMENT LIST ================= */}
          {!activeHistoryLoading &&
            (!activeHistoryQuery.isError || activeHistoryQuery.data) &&
            activeTab === "payment" &&
            customerPayments.length > 0 && (
              <ul className="space-y-2.5 text-sm">
                {customerPayments.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-gray-200/80 bg-gray-50/80 px-3.5 py-3 shadow-2xs"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-gray-700">
                        {new Date(p.paymentDate)
                          .toLocaleDateString("en-GB")
                          .replace(/\//g, "-")}{" "}
                        <span className="ml-1 rounded bg-gray-200/70 px-1.5 py-0.5 text-xs font-semibold text-gray-600">
                          #{p.id}
                        </span>
                      </p>
                      {p.remark && (
                        <p className="mt-1 break-words text-xs leading-normal text-gray-500">
                          {p.remark}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-base font-bold text-emerald-700">
                      ${formatAmount(p.amount)}
                    </span>
                  </li>
                ))}
              </ul>
            )}

          {/* ================= SALE LIST ================= */}
          {!activeHistoryLoading &&
            (!activeHistoryQuery.isError || activeHistoryQuery.data) &&
            activeTab === "sale" &&
            customerSales.length > 0 && (
              <ul className="space-y-2.5 text-sm">
                {customerSales.map((s) => (
                  <li
                    key={s.id}
                    className="rounded-xl border border-gray-200/80 bg-gray-50/80 shadow-2xs transition-colors hover:border-indigo-200 hover:bg-indigo-50/30 active:bg-indigo-50/50"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/sales/SaleDetails/${s.id}`, {
                          state: { customer },
                        })
                      }
                      className="flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-gray-700">
                          {new Date(s.createdAt)
                            .toLocaleDateString("en-GB")
                            .replace(/\//g, ".")}
                          {s.convertedFromDraft && (
                            <span className="ml-2 inline-flex items-center gap-1 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                              <FiCheckCircle size={11} /> ពីព្រាង
                            </span>
                          )}
                        </p>
                        {s.itemNames?.length > 0 && (
                          <p className="mt-0.5 break-words text-xs font-semibold leading-normal text-gray-500">
                            {s.itemNames.join(", ")}
                          </p>
                        )}
                      </div>
                      <span className="shrink-0 text-base font-bold text-gray-900">
                        ${formatAmount(s.totalPrice)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

          {activeTab === "pending" && (
            <section className="space-y-4">
              <div className="space-y-3 rounded-xl border border-indigo-100 bg-indigo-50/50 p-3">
                <h2 className="text-sm font-bold text-indigo-900">បង្កើតការលក់ព្រាង</h2>
                {productsQuery.isError && (
                  <p role="alert" className="text-xs text-red-700">
                    មិនអាចផ្ទុកផលិតផលបានទេ។ សូមប្តូរផ្ទាំង ហើយព្យាយាមម្ដងទៀត។
                  </p>
                )}
                <div className="relative col-span-2">
                  <input
                    value={draftProductSearch}
                    onChange={(event) => {
                      setDraftProductSearch(event.target.value);
                      setDraftForm((current) => ({ ...current, productId: "", price: "" }));
                    }}
                    disabled={productsQuery.isLoading}
                    placeholder="ស្វែងរកតាមឈ្មោះ ឬឈ្មោះហៅផ្សេងៗ"
                    aria-label="ស្វែងរកផលិតផល"
                    autoComplete="off"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  {!draftForm.productId && draftProductSearch.trim() && (
                    <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-lg">
                      {filteredDraftProducts.length === 0 ? (
                        <li className="px-3 py-2 text-xs text-slate-500">រកមិនឃើញផលិតផល</li>
                      ) : filteredDraftProducts.map((product) => (
                        <li key={product.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setDraftForm((current) => ({
                                ...current,
                                productId: String(product.id),
                                price: product.price == null ? "" : String(product.price),
                              }));
                              setDraftProductSearch(product.name);
                            }}
                            className="w-full px-3 py-2 text-left text-xs hover:bg-indigo-50"
                          >
                            <span className="font-semibold">{product.name}</span>
                            {product.alternativeNames && (
                              <span className="ml-1 text-slate-500">({product.alternativeNames})</span>
                            )}
                            <span className="ml-1 text-slate-500">· ស្តុក {product.stock}</span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  {draftForm.productId && (
                    <p className="mt-1 text-[11px] text-slate-500">
                      ជ្រើសរើសផលិតផលត្រឹមត្រូវ: {products.find((item) => item.id === Number(draftForm.productId))?.name}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min="0.000001"
                    step="any"
                    value={draftForm.qty}
                    onChange={(event) =>
                      setDraftForm((current) => ({ ...current, qty: event.target.value }))
                    }
                    placeholder="ចំនួន"
                    aria-label="ចំនួន"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={draftForm.price}
                    onChange={(event) =>
                      setDraftForm((current) => ({ ...current, price: event.target.value }))
                    }
                    placeholder="តម្លៃលក់ / ឯកតា"
                    aria-label="តម្លៃលក់ក្នុងមួយឯកតា"
                    className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="button"
                  onClick={addDraftItem}
                  className="w-full rounded-lg bg-white px-3 py-2 text-sm font-semibold text-indigo-700 ring-1 ring-indigo-200"
                >
                  បន្ថែមទំនិញ
                </button>

                {draftItems.length > 0 && (
                  <ul className="divide-y divide-indigo-100 rounded-lg bg-white px-3">
                    {draftItems.map((item, index) => (
                      <li key={`${item.product.id}-${index}`} className="flex items-center justify-between gap-2 py-2 text-xs">
                        <span className="min-w-0 break-words">
                          {item.product.name} · {item.qty} × ${money(item.price)}
                        </span>
                        <span className="shrink-0 font-semibold">${money(item.lineTotal)}</span>
                        <button
                          type="button"
                          aria-label={`លុប ${item.product.name}`}
                          onClick={() => setDraftItems((current) => current.filter((_, i) => i !== index))}
                          className="rounded p-1 text-red-600"
                        >
                          <FiTrash2 size={15} />
                        </button>
                      </li>
                    ))}
                    <li className="flex justify-between py-2 text-sm font-bold">
                      <span>សរុប</span>
                      <span>${money(draftTotal)}</span>
                    </li>
                  </ul>
                )}
                <input
                  value={draftRemark}
                  onChange={(event) => setDraftRemark(event.target.value)}
                  placeholder="ចំណាំ (ជាជម្រើស)"
                  aria-label="ចំណាំការលក់ព្រាង"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                {draftFormError && <p role="alert" className="text-xs text-red-700">{draftFormError}</p>}
                <button
                  type="button"
                  onClick={saveSaleDraft}
                  disabled={createDraftMutation.isPending || draftItems.length === 0}
                  className="w-full rounded-lg bg-indigo-600 px-3 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {createDraftMutation.isPending ? "កំពុងរក្សាទុក..." : "រក្សាទុកការលក់ព្រាង"}
                </button>
              </div>

              {convertDraftMutation.isError && (
                <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {convertDraftMutation.error.response?.data?.message ||
                    "មិនអាចបម្លែងបានទេ។ ពិនិត្យស្តុក ឬទិញទំនិញពីផ្ទាំង «ទំនិញត្រូវទិញ» ជាមុន។"}
                </p>
              )}
              {draftsQuery.isError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  មិនអាចផ្ទុកការលក់ព្រាងបានទេ។{" "}
                  <button type="button" onClick={() => draftsQuery.refetch()} className="font-semibold underline">
                    ព្យាយាមម្ដងទៀត
                  </button>
                </div>
              )}
              {draftsQuery.isLoading ? (
                <div className="flex justify-center py-4"><FiLoader className="animate-spin text-indigo-600" /></div>
              ) : (
                <div className="space-y-2">
                  <h2 className="text-sm font-bold text-slate-800">រង់ចាំដឹក ({draftsQuery.data?.length || 0})</h2>
                  {(draftsQuery.data || []).length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-300 p-5 text-center text-xs text-slate-500">
                      មិនមានការលក់ព្រាងទេ។
                    </p>
                  ) : (
                    draftsQuery.data.map((draft) => (
                      <article key={draft.id} className="space-y-2 rounded-xl border border-slate-200 bg-white p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-slate-700">
                              ព្រាង #{draft.id} · {formatReminderDate(draft.createdAt)}
                            </p>
                            <ul className="mt-1 space-y-0.5 text-xs text-slate-600">
                              {draft.items.map((item, index) => (
                                <li key={`${item.productId}-${index}`}>
                                  {item.productName} · {item.qty} × ${money(item.price)} = ${money(item.lineTotal)}
                                </li>
                              ))}
                            </ul>
                            {draft.remark && <p className="mt-1 text-xs text-slate-500">{draft.remark}</p>}
                          </div>
                          <strong className="shrink-0 text-sm">${money(draft.totalPrice)}</strong>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm(`លុបការលក់ព្រាង #${draft.id}?`)) {
                                deleteDraftMutation.mutate(draft.id);
                              }
                            }}
                            disabled={deleteDraftMutation.isPending}
                            aria-label={`លុបការលក់ព្រាង ${draft.id}`}
                            className="rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-50"
                          >
                            <FiTrash2 size={15} />
                          </button>
                          <button
                            type="button"
                            onClick={() => convertDraftMutation.mutate(draft.id)}
                            disabled={convertDraftMutation.isPending}
                            className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            <FiCheckCircle size={15} />
                            {convertDraftMutation.isPending ? "កំពុងបម្លែង..." : "ដឹករួច · បម្លែងជាការលក់"}
                          </button>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              )}
            </section>
          )}

          {/* ================= PAGINATION FOOTER ================= */}
          {activeTab !== "pending" && !activeHistoryLoading && loadedHistoryCount > 0 && (
            <div className="space-y-3 pt-1 text-center">
              <p className="text-xs font-medium text-gray-400">
                បង្ហាញ {loadedHistoryCount} ក្នុងចំណោម {historyCount} កំណត់ត្រា
              </p>
              {activeHistoryQuery.hasNextPage && (
                <button
                  type="button"
                  onClick={() => activeHistoryQuery.fetchNextPage()}
                  disabled={activeHistoryQuery.isFetchingNextPage}
                  className="w-full rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 active:scale-[0.99] disabled:opacity-60"
                >
                  {activeHistoryQuery.isFetchingNextPage
                    ? "កំពុងផ្ទុក..."
                    : "ផ្ទុកប្រវត្តិចាស់ៗ"}
                </button>
              )}
              {activeHistoryQuery.isFetchNextPageError && (
                <p className="text-xs font-medium text-red-600">
                  មិនអាចផ្ទុកទំព័របន្ទាប់បានទេ
                </p>
              )}
            </div>
          )}

          {/* ================= FLOATING ACTION BUTTON ================= */}
          <button
            type="button"
            onClick={() =>
              navigate(
                activeTab === "payment"
                  ? `/payments/add/${customer?.id}`
                  : `/sales/ProductSale?customerId=${customer?.id}`,
                { state: { customer } }
              )
            }
            disabled={!customer}
            aria-label={
              activeTab === "payment" ? "បង់ប្រាក់បន្ថែម" : "លក់បន្ថែម"
            }
            title={activeTab === "payment" ? "បង់ប្រាក់បន្ថែម" : "លក់បន្ថែម"}
            className="fixed bottom-20 right-5 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg
              stroke="currentColor"
              fill="none"
              strokeWidth="2.2"
              viewBox="0 0 24 24"
              strokeLinecap="round"
              strokeLinejoin="round"
              height="24"
              width="24"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}