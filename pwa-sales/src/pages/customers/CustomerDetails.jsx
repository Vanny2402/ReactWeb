import { useMemo, useState } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import {
  FiDollarSign,
  FiLoader,
  FiPlus,
  FiShoppingCart,
  FiX,
} from "react-icons/fi";
import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import customerApi from "../../api/customerApi";
import saleDraftApi from "../../api/saleDraftApi";
import {
  getMessengerAppUrl,
  getMessengerUrl,
  isMobileDevice,
} from "../../utils/messenger";
import { getAllProducts } from "../../api/productApi";
import CustomerProfileCard from "./components/CustomerProfileCard";
import CustomerHistoryPanel from "./components/CustomerHistoryPanel";
import CustomerSaleDraftPanel from "./components/CustomerSaleDraftPanel";

const EMPTY_PRODUCTS = Object.freeze([]);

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
  const [quickActionsOpen, setQuickActionsOpen] = useState(false);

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
    onSuccess: (convertedDraft) => {
      queryClient.setQueryData(["sale-drafts", id], (drafts) =>
        Array.isArray(drafts)
          ? drafts.filter((draft) => draft.id !== convertedDraft.id)
          : drafts
      );
      let updatedCustomer;
      queryClient.setQueryData(["customer", id], (current) => {
        if (!current) return current;
        updatedCustomer = {
          ...current,
          totalDebt:
            Number(current.totalDebt || 0) +
            Number(convertedDraft.totalPrice || 0),
        };
        return updatedCustomer;
      });
      queryClient.invalidateQueries({ queryKey: ["sale-draft-pending-purchase"], refetchType: "none" });
      queryClient.invalidateQueries({ queryKey: ["customer-sales", id], refetchType: "none" });
      queryClient.invalidateQueries({ queryKey: ["customer", id], refetchType: "none" });
      queryClient.invalidateQueries({ queryKey: ["customers"], refetchType: "none" });
      queryClient.invalidateQueries({ queryKey: ["products"], refetchType: "none" });
      queryClient.invalidateQueries({ queryKey: ["sales"], refetchType: "none" });
      queryClient.invalidateQueries({ queryKey: ["sales-summary"], refetchType: "none" });

      if (convertedDraft.saleId == null) {
        console.error("Converted sale draft did not include its sale ID.");
        window.alert("ការលក់ត្រូវបានបម្លែង ប៉ុន្តែមិនអាចបើកវិក្កយបត្របានទេ");
        return;
      }

      const customerForDetails =
        updatedCustomer ||
        queryClient.getQueryData(["customer", id]) || {
          id: convertedDraft.customerId,
          name: convertedDraft.customerName,
          totalDebt: Number(convertedDraft.totalPrice || 0),
        };
      navigate(`/sales/SaleDetails/${convertedDraft.saleId}`, {
        state: { customer: customerForDetails },
      });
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

  /* ================= MEMO DATA ================= */
  const customerPayments = useMemo(() => {
    return paymentsQuery.data?.pages.flatMap((page) => page.content) ?? [];
  }, [paymentsQuery.data]);

  const customerSales = useMemo(() => {
    return salesQuery.data?.pages.flatMap((page) => page.content) ?? [];
  }, [salesQuery.data]);

  const salesWithPaymentStatus = useMemo(() => {
    let remainingDebt = Math.max(0, Number(customer?.totalDebt) || 0);

    return customerSales.map((sale) => {
      const total = Math.max(0, Number(sale.totalPrice) || 0);
      const paidAtSale = Math.min(
        total,
        Math.max(0, Number(sale.paidAmount) || 0)
      );
      const originalDebt = Math.max(0, total - paidAtSale);
      const currentDebt = Math.min(remainingDebt, originalDebt);
      remainingDebt = Math.max(0, remainingDebt - currentDebt);

      const amountPaid = total - currentDebt;
      const paymentStatus =
        currentDebt <= 0.005
          ? "PAID"
          : amountPaid <= 0.005
            ? "UNPAID"
            : "PARTIAL";

      return { ...sale, paymentStatus };
    });
  }, [customerSales, customer?.totalDebt]);

  const historyCount = activeHistoryQuery.data?.pages[0]?.totalElements ?? 0;
  const loadedHistoryCount =
    activeTab === "payment" ? customerPayments.length : customerSales.length;
  const refreshSalesHistory = async () => {
    await Promise.all([
      queryClient.resetQueries({ queryKey: ["customer-sales", id] }),
      customerQuery.refetch(),
    ]);
  };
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

  const openPaymentForm = () => {
    setQuickActionsOpen(false);
    navigate(`/payments/add/${customer.id}`, {
      state: { customer, returnTo: location.pathname },
    });
  };

  const openNormalSaleForm = () => {
    setQuickActionsOpen(false);
    navigate(`/sales/ProductSale?customerId=${customer.id}`, {
      state: { customer, returnTo: location.pathname },
    });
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
          <CustomerProfileCard
            customer={customer}
            listRestore={listRestore}
            navigate={navigate}
            messengerUrl={
              customer
                ? isMobileDevice()
                  ? getMessengerAppUrl(customer)
                  : getMessengerUrl(customer)
                : ""
            }
            activeTab={activeTab}
            onTabChange={setActiveTab}
          />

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

          {activeTab !== "pending" && (
            <CustomerHistoryPanel
              activeTab={activeTab}
              activeHistoryLoading={activeHistoryLoading}
              activeHistoryQuery={activeHistoryQuery}
              historyCount={historyCount}
              loadedHistoryCount={loadedHistoryCount}
              payments={customerPayments}
              sales={salesWithPaymentStatus}
              onRefreshSales={refreshSalesHistory}
              isRefreshingSales={salesQuery.isRefetching || customerQuery.isFetching}
              onOpenPayment={(payment) =>
                navigate(`/payments/${payment.id}`, {
                  state: { customer, payment },
                })
              }
              onOpenSale={(sale) =>
                navigate(`/sales/SaleDetails/${sale.id}`, {
                  state: { customer },
                })
              }
            />
          )}

          {activeTab === "pending" && (
            <CustomerSaleDraftPanel
              productsQuery={productsQuery}
              filteredDraftProducts={filteredDraftProducts}
              draftProductSearch={draftProductSearch}
              setDraftProductSearch={setDraftProductSearch}
              draftForm={draftForm}
              setDraftForm={setDraftForm}
              draftItems={draftItems}
              setDraftItems={setDraftItems}
              draftTotal={draftTotal}
              draftRemark={draftRemark}
              setDraftRemark={setDraftRemark}
              draftFormError={draftFormError}
              addDraftItem={addDraftItem}
              saveSaleDraft={saveSaleDraft}
              draftsQuery={draftsQuery}
              createDraftMutation={createDraftMutation}
              deleteDraftMutation={deleteDraftMutation}
              convertDraftMutation={convertDraftMutation}
            />
          )}
        </div>
      </div>

      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-40 mx-auto flex max-w-md flex-col items-end gap-2 px-4">
        {quickActionsOpen && (
          <div
            id="customer-quick-actions"
            className="pointer-events-auto grid min-w-56 gap-1 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl"
          >
            <button
              type="button"
              onClick={openPaymentForm}
              className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-slate-700 transition hover:bg-emerald-50 hover:text-emerald-700"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <FiDollarSign size={17} />
              </span>
              បន្ថែមការបង់ប្រាក់
            </button>
            <button
              type="button"
              onClick={openNormalSaleForm}
              className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-left text-sm font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <FiShoppingCart size={17} />
              </span>
              បង្កើតការលក់ធម្មតា
            </button>
          </div>
        )}
        <button
          type="button"
          aria-label={quickActionsOpen ? "បិទសកម្មភាពរហ័ស" : "បន្ថែមការបង់ប្រាក់ ឬការលក់"}
          aria-expanded={quickActionsOpen}
          aria-controls="customer-quick-actions"
          onClick={() => setQuickActionsOpen((open) => !open)}
          className="pointer-events-auto flex h-14 w-14 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg shadow-indigo-900/25 transition hover:bg-indigo-700 active:scale-95"
        >
          {quickActionsOpen ? <FiX size={23} /> : <FiPlus size={25} />}
        </button>
      </div>
    </div>
  );
}