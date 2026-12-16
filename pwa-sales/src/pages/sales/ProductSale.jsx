import { useState, useCallback, useMemo, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ShoppingCartIcon } from "@heroicons/react/24/solid";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import NumericKeypadInput from "../../components/NumericKeypadInput";
import saleApi from "../../api/saleApi";
import { getAllProducts } from "../../api/productApi";
import { getAllCustomers } from "../../api/customerApi";
import { format2Digit, formatUsdKhrLine } from "../../utils/formatAmount";
import { applyCustomerDebtChange } from "../../utils/customerCache";
import {
  clearTransactionDraft,
  readTransactionDraft,
  writeTransactionDraft,
} from "../../utils/transactionDraft";
export const USD_TO_KHR_RATE = 4000;

/** When this customer is selected, payment amount tracks invoice (cart) total. */
const AUTO_FILL_PAYMENT_CUSTOMER_ID = 39;
const SALE_DRAFT_KEY = "myinvoice.sale-draft";

const controlClassName =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-800 shadow-2xs transition placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500";

export default function ProductSale() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  /* ================= URL PARAMS ================= */
  const params = new URLSearchParams(location.search);
  const defaultProductId = params.get("productId") || "";
  const defaultCustomerId = params.get("customerId") || "";
  const customerFromNav = location.state?.customer;

  /* ================= STATE ================= */
  const [draftLoad] = useState(() => {
    try {
      return { draft: readTransactionDraft(SALE_DRAFT_KEY), error: "" };
    } catch (error) {
      console.error("Could not load sale draft", error);
      return { draft: null, error: "មិនអាចផ្ទុកសេចក្តីព្រាងការលក់បានទេ" };
    }
  });
  const [cartItems, setCartItems] = useState(() => draftLoad.draft?.cartItems ?? []);
  const [customerLocked, setCustomerLocked] = useState(
    () => Boolean(draftLoad.draft?.cartItems?.length)
  );
  const [draftEnabled, setDraftEnabled] = useState(Boolean(draftLoad.draft));
  const [draftMessage, setDraftMessage] = useState(
    draftLoad.draft ? "បានស្ដារសេចក្តីព្រាងដែលបានរក្សាទុក" : ""
  );
  const [draftError, setDraftError] = useState(draftLoad.error);
  const [skipProductAutofill, setSkipProductAutofill] = useState(
    Boolean(draftLoad.draft)
  );

  const [form, setForm] = useState(() => ({
    productId: defaultProductId,
    customerId: defaultCustomerId,
    qty: "",
    price: "",
    paidAmount: "",
    remark: "",
    ...draftLoad.draft?.form,
  }));

  const saveDraft = () => {
    try {
      writeTransactionDraft(SALE_DRAFT_KEY, { form, cartItems });
      setDraftEnabled(true);
      setDraftError("");
      setDraftMessage("សេចក្តីព្រាងត្រូវបានរក្សាទុកនៅលើឧបករណ៍នេះ");
      return true;
    } catch (error) {
      console.error("Could not save sale draft", error);
      setDraftError("មិនអាចរក្សាទុកសេចក្តីព្រាងការលក់បានទេ");
      return false;
    }
  };

  useEffect(() => {
    if (!draftEnabled) return undefined;

    const timer = setTimeout(() => {
      try {
        writeTransactionDraft(SALE_DRAFT_KEY, { form, cartItems });
        setDraftError("");
      } catch (error) {
        console.error("Could not autosave sale draft", error);
        setDraftError("មិនអាចរក្សាទុកសេចក្តីព្រាងការលក់បានទេ");
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [draftEnabled, form, cartItems]);

  const discardDraft = () => {
    if (!window.confirm("តើអ្នកចង់លុបសេចក្តីព្រាងការលក់នេះមែនទេ?")) return;

    try {
      clearTransactionDraft(SALE_DRAFT_KEY);
      setDraftEnabled(false);
      setCartItems([]);
      setCustomerLocked(false);
      setForm({
        productId: defaultProductId,
        customerId: defaultCustomerId,
        qty: "",
        price: "",
        paidAmount: "",
        remark: "",
      });
      setSkipProductAutofill(false);
      setDraftMessage("សេចក្តីព្រាងត្រូវបានលុប");
      setDraftError("");
    } catch (error) {
      console.error("Could not discard sale draft", error);
      setDraftError("មិនអាចលុបសេចក្តីព្រាងការលក់បានទេ");
    }
  };

  /* ================= QUERIES ================= */
  const { data: products = [], isLoading: loadingProducts } = useQuery({
    queryKey: ["products"],
    queryFn: getAllProducts,
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: getAllCustomers,
  });

  /* ================= SORT PRODUCTS ================= */
  const sortedProducts = useMemo(() => {
    return [...products].sort((a, b) => a.name.localeCompare(b.name));
  }, [products]);

  /* ================= AUTO-FILL PRODUCT ================= */
  useEffect(() => {
    if (skipProductAutofill) return;
    if (!defaultProductId || products.length === 0) return;

    const product = products.find((p) => p.id === Number(defaultProductId));
    if (product && form.price !== product.price) {
      requestAnimationFrame(() => {
        setForm((prev) => ({
          ...prev,
          productId: defaultProductId,
          price: product.price,
        }));
      });
    }
  }, [defaultProductId, form.price, products, skipProductAutofill]);

  /* ================= SELECTED CUSTOMER ================= */
  const selectedCustomer =
    customers.find((c) => c.id === Number(form.customerId)) ??
    (customerFromNav?.id === Number(form.customerId)
      ? customerFromNav
      : undefined);
  const customerOptions =
    customers.length > 0
      ? customers
      : customerFromNav
        ? [customerFromNav]
        : [];
  const totalDebt = selectedCustomer?.totalDebt || 0;

  /* ================= FORM HANDLERS ================= */
  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }, []);

  const handleProductChange = useCallback(
    (value) => {
      const product = products.find((p) => p.id === Number(value));
      setForm((prev) => ({
        ...prev,
        productId: value,
        price: product ? product.price : "",
      }));
    },
    [products]
  );

  /* ================= CART ================= */
  const handleAddToCart = () => {
    if (!form.customerId) return alert("សូមជ្រើសរើសអតិថិជន");
    if (!form.productId || !form.qty || !form.price)
      return alert("សូមបញ្ចូល ផលិតផល ចំនួន និង តម្លៃ!");

    const product = products.find((p) => p.id === Number(form.productId));
    if (!product) return;

    const qty = Number(form.qty);
    if (!Number.isFinite(qty) || qty <= 0)
      return alert("ចំនួន ត្រូវតែធំជាងសូន្យ");

    const availableStock = Number(product.stock || 0);
    if (availableStock <= 0)
      return alert(`ផលិតផល "${product.name}" អស់ពីស្តុកហើយ!`);
    if (qty > availableStock)
      return alert(`ចំនួនស្តុកមានត្រឹមតែ ${availableStock}`);

    const lineTotal = qty * Number(form.price);
    setCartItems((prev) => [
      ...prev,
      {
        product: { id: product.id, name: product.name },
        qty,
        price: Number(form.price),
        lineTotal,
      },
    ]);

    setCustomerLocked(true);
    setForm((prev) => ({
      ...prev,
      qty: "",
      paidAmount:
        Number(prev.customerId) === AUTO_FILL_PAYMENT_CUSTOMER_ID
          ? String(total + lineTotal)
          : prev.paidAmount,
    }));
  };

  const handleRemove = (index) => {
    const removedItem = cartItems[index];
    if (!removedItem) return;

    const nextItems = cartItems.filter((_, itemIndex) => itemIndex !== index);
    setCartItems(nextItems);
    setCustomerLocked(nextItems.length > 0);

    if (Number(form.customerId) === AUTO_FILL_PAYMENT_CUSTOMER_ID) {
      const nextTotal = nextItems.reduce((sum, item) => sum + item.lineTotal, 0);
      setForm((prev) => ({
        ...prev,
        paidAmount: nextTotal > 0 ? String(nextTotal) : "",
      }));
    }
  };

  /* ================= TOTALS ================= */
  const total = cartItems.reduce((sum, item) => sum + item.lineTotal, 0);

  const paid = Number(form.paidAmount || 0);
  const debt = total - paid;

  /* ================= SAVE ================= */
  const saveMutation = useMutation({
    mutationFn: saleApi.createSale,
    onSuccess: (response) => {
      const savedSale = response?.data ?? response;
      try {
        clearTransactionDraft(SALE_DRAFT_KEY);
      } catch (error) {
        console.error("Sale saved, but draft could not be cleared", error);
        window.alert("ការលក់បានរក្សាទុក ប៉ុន្តែមិនអាចលុបសេចក្តីព្រាងបានទេ");
      }
      setDraftEnabled(false);
      const customerId = Number(form.customerId);
      const debtChange = Number(savedSale?.debt ?? total - paid);

      applyCustomerDebtChange(queryClient, customerId, debtChange);

      queryClient.invalidateQueries({
        queryKey: ["products"],
        refetchType: "none",
      });
      queryClient.invalidateQueries({
        queryKey: ["product-sales-history"],
        refetchType: "none",
      });
      queryClient.invalidateQueries({
        queryKey: ["product-history-summary"],
        refetchType: "none",
      });
      queryClient.invalidateQueries({
        queryKey: ["customer-sales", customerId],
        refetchType: "none",
      });
      queryClient.invalidateQueries({
        queryKey: ["payment-report-page"],
        refetchType: "none",
      });
      queryClient.invalidateQueries({ queryKey: ["sales"] });
      queryClient.invalidateQueries({ queryKey: ["sales-summary"] });
      if (savedSale?.id == null) {
        console.error("Sale saved, but the response did not include its ID.");
        window.alert("ការលក់បានរក្សាទុក ប៉ុន្តែមិនអាចបើកវិក្កយបត្របានទេ");
        navigate("/sales/list", { replace: true });
        return;
      }

      const customerForDetails = selectedCustomer
        ? {
            ...selectedCustomer,
            totalDebt:
              Number(selectedCustomer.totalDebt || 0) + debtChange,
          }
        : { id: customerId };
      navigate(`/sales/SaleDetails/${savedSale.id}`, {
        replace: true,
        state: { sale: savedSale, customer: customerForDetails },
      });
    },
    onError: () => alert("បរាជ័យ"),
  });

  const handleSave = () => {
    if (cartItems.length === 0)
      return alert("សូមបន្ថែមយ៉ាងហោចណាស់ ១ ផលិតផលទៅកន្ត្រក");
    if (!form.customerId) return alert("សូមជ្រើសរើសអតិថិជន");
    if (paid < 0) return alert("ទឹកប្រាក់បង់ មិនត្រឹមត្រូវ");
    if (paid > totalDebt + total)
      return alert("ទឹកប្រាក់បង់លើសពីបំណុល");

    saveMutation.mutate({
      customer: { id: Number(form.customerId) },
      paidAmount: paid,
      remark: form.remark,
      items: cartItems.map((i) => ({
        product: { id: i.product.id },
        qty: i.qty,
        price: i.price,
      })),
    });
  };

  /* ================= UI ================= */
  return (
    <div className="mx-auto w-full max-w-2xl space-y-2.5 px-2.5 py-2.5 sm:px-5 sm:py-4">
      {draftMessage && (
        <p
          role="status"
          className="rounded-xl border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-800 sm:text-sm"
        >
          {draftMessage}
        </p>
      )}
      {draftError && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 sm:text-sm"
        >
          {draftError}
        </p>
      )}

      {/* Customer & Product Selection Card */}
      <section className="space-y-2.5 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs sm:p-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <SearchCustomer
            placeholder="អតិថិជន *"
            ariaLabel="អតិថិជន"
            options={customerOptions}
            value={form.customerId}
            disabled={customerLocked}
            onChange={(value) =>
              setForm((prev) => ({
                ...prev,
                customerId: value,
                paidAmount:
                  Number(value) === AUTO_FILL_PAYMENT_CUSTOMER_ID
                    ? total > 0
                      ? String(total)
                      : ""
                    : prev.paidAmount,
              }))
            }
          />

          <SearchProduct
            placeholder="ផលិតផល *"
            ariaLabel="ផលិតផល"
            options={sortedProducts}
            value={form.productId}
            onChange={handleProductChange}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <InputField
            placeholder="ចំនួន"
            aria-label="ចំនួន"
            name="qty"
            value={form.qty}
            onChange={handleChange}
            type="number"
            step="any"
            inputMode="decimal"
            lang="en"
            inputClassName="tabular-nums"
          />
          <InputField
            placeholder="តម្លៃ $"
            aria-label="តម្លៃ $"
            name="price"
            value={form.price}
            onChange={handleChange}
            type="number"
            step="0.01"
            inputMode="decimal"
            lang="en"
            inputClassName="min-w-0 text-base tabular-nums"
          />
        </div>

        <p className="border-t border-slate-200 pt-2 text-xs font-medium text-red-600 tabular-nums">
          អត្រាប្ដូរប្រាក់: 1$ = {USD_TO_KHR_RATE.toLocaleString()}៛
        </p>

        {loadingProducts && (
          <p className="text-xs text-slate-500 sm:text-sm">កំពុងផ្ទុកផលិតផល...</p>
        )}

        <button
          type="button"
          onClick={handleAddToCart}
          disabled={loadingProducts}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-400"
        >
          <ShoppingCartIcon className="h-5 w-5 shrink-0" />
          <span>បន្ថែមទៅកន្ត្រក</span>
        </button>
      </section>

      {/* Cart Items */}
      {cartItems.length > 0 && (
        <CartTable
          items={cartItems}
          onRemove={handleRemove}
          total={total}
          debt={debt}
        />
      )}

      {/* Payment, Remark & Actions Card */}
      <section className="space-y-2.5 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs sm:p-4">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <InputField
            placeholder="ទឹកប្រាក់បង់ $"
            aria-label="ទឹកប្រាក់បង់ $"
            name="paidAmount"
            value={form.paidAmount}
            onChange={handleChange}
            type="number"
            step="0.01"
            inputMode="decimal"
            lang="en"
            inputClassName="tabular-nums"
          />
          <InputField
            placeholder="ចំណាំ"
            aria-label="ចំណាំ"
            name="remark"
            value={form.remark}
            onChange={handleChange}
          />
        </div>

        <div className="space-y-2 pt-1">
          <div className="flex gap-2">
            {draftEnabled && (
              <button
                type="button"
                onClick={discardDraft}
                className="flex-1 rounded-xl bg-red-100 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-200 active:scale-[0.99] sm:text-sm"
              >
                លុបសេចក្តីព្រាង
              </button>
            )}
            <button
              type="button"
              onClick={saveDraft}
              className="flex-1 rounded-xl bg-blue-100 px-3 py-2 text-xs font-semibold text-blue-800 transition hover:bg-blue-200 active:scale-[0.99] sm:text-sm"
            >
              រក្សាទុកសេចក្តីព្រាង
            </button>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saveMutation.isPending}
            className="w-full rounded-xl bg-green-600 px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-green-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {saveMutation.isPending ? "កំពុងរក្សាទុក..." : "យល់ព្រម"}
          </button>
        </div>
      </section>
    </div>
  );
}

/* ================= SEARCH CUSTOMER ================= */
function SearchCustomer({ placeholder, ariaLabel, options, value, onChange, disabled }) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.id === Number(value));
  const filtered = useMemo(
    () =>
      options.filter((option) =>
        option.name.toLowerCase().includes(search.toLowerCase())
      ),
    [options, search]
  );

  return (
    <SearchDropdown
      placeholder={placeholder}
      ariaLabel={ariaLabel}
      search={search}
      selectedName={selected?.name}
      setSearch={setSearch}
      open={open}
      setOpen={setOpen}
      disabled={disabled}
      onFocus={() => {
        setSearch(selected?.name ?? "");
        setOpen(true);
      }}
      options={filtered}
      onSelect={(o) => onChange(o.id)}
    />
  );
}

/* ================= SEARCH PRODUCT ================= */
function SearchProduct({ placeholder, ariaLabel, options, value, onChange }) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const selected = options.find((option) => option.id === Number(value));
  const filtered = useMemo(
    () => {
      const query = search.trim().toLowerCase();
      return options.filter((option) =>
        option.name.toLowerCase().includes(query) ||
        String(option.alternativeNames || "")
          .split(",")
          .some((name) => name.trim().toLowerCase().includes(query))
      );
    },
    [options, search]
  );

  return (
    <SearchDropdown
      placeholder={placeholder}
      ariaLabel={ariaLabel}
      search={search}
      selectedName={selected?.name}
      setSearch={setSearch}
      open={open}
      setOpen={setOpen}
      onFocus={() => {
        setSearch(selected?.name ?? "");
        setOpen(true);
      }}
      options={filtered}
      renderItem={(o) =>
        `${o.name}${o.alternativeNames ? ` · ${o.alternativeNames}` : ""} (${o.stock})`
      }
      onSelect={(o) => onChange(o.id)}
    />
  );
}

/* ================= GENERIC SEARCH DROPDOWN ================= */
function SearchDropdown({
  placeholder,
  ariaLabel,
  search,
  selectedName,
  setSearch,
  open,
  setOpen,
  options,
  onSelect,
  renderItem,
  disabled,
  onFocus,
}) {
  return (
    <div className="relative min-w-0">
      <input
        value={open ? search : selectedName ?? search}
        lang="km"
        inputMode="text"
        disabled={disabled}
        aria-label={ariaLabel}
        onChange={(e) => {
          setSearch(e.target.value);
          setOpen(true);
        }}
        onFocus={onFocus}
        className={controlClassName}
        placeholder={placeholder}
      />
      {open && search && (
        <ul className="absolute z-20 mt-1 max-h-60 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
          {options.length > 0 ? (
            options.map((o) => (
              <li
                key={o.id}
                onClick={() => {
                  onSelect(o);
                  setSearch(o.name);
                  setOpen(false);
                }}
                className="cursor-pointer px-3.5 py-2 text-xs text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700 sm:text-sm"
              >
                {renderItem ? renderItem(o) : o.name}
              </li>
            ))
          ) : (
            <li className="px-3.5 py-2 text-xs text-slate-400 sm:text-sm">
              មិនមានទិន្នន័យ
            </li>
          )}
        </ul>
      )}
    </div>
  );
}

/* ================= REUSABLE ================= */
function InputField({
  type = "text",
  inputMode = "text",
  lang = "km",
  inputClassName = "",
  ...props
}) {
  const inputProps = {
    type,
    inputMode,
    lang,
    ...props,
    className: `${controlClassName} ${inputClassName}`.trim(),
  };

  return type === "number" ? (
    <NumericKeypadInput {...inputProps} />
  ) : (
    <input {...inputProps} />
  );
}

function CartTable({ items, onRemove, total, debt }) {
  return (
    <div className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
      <table className="w-full table-fixed border-collapse text-[11px] sm:text-sm">
        {/* HEADER */}
        <thead className="border-b border-slate-200 bg-slate-100 text-slate-700">
          <tr>
            <th className="w-[45%] px-2 py-2 text-left font-semibold">ផលិតផល</th>
            <th className="w-[12%] px-1 py-2 text-center font-semibold">ចំនួន</th>
            <th className="w-[18%] px-1.5 py-2 text-right font-semibold">តម្លៃ</th>
            <th className="w-[20%] px-1.5 py-2 text-right font-semibold">សរុប</th>
            <th className="w-[5%] px-1 py-2 text-center font-semibold">✕</th>
          </tr>
        </thead>

        {/* BODY */}
        <tbody className="divide-y divide-slate-200">
          {items.map((i, idx) => (
            <tr key={idx} className="transition-colors hover:bg-slate-50/80">
              <td className="px-2 py-1.5 text-left font-medium break-words text-slate-800 sm:py-2">
                {i.product.name}
              </td>
              <td className="px-1 py-1.5 text-center text-slate-700 tabular-nums sm:py-2">
                {i.qty}
              </td>
              <td className="px-1.5 py-1.5 text-right whitespace-nowrap text-slate-700 tabular-nums sm:py-2">
                ${format2Digit(i.price)}
              </td>
              <td className="px-1.5 py-1.5 text-right font-medium whitespace-nowrap text-slate-900 tabular-nums sm:py-2">
                ${format2Digit(i.lineTotal)}
              </td>
              <td className="py-1.5 text-center sm:py-2">
                <button
                  type="button"
                  onClick={() => onRemove(idx)}
                  className="rounded text-red-600 transition hover:bg-red-50 active:scale-90"
                >
                  ❌
                </button>
              </td>
            </tr>
          ))}

          {/* TOTAL */}
          <tr className="border-t border-slate-200 bg-slate-50">
            <td colSpan={5} className="px-2.5 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 sm:text-sm">
                  សរុប
                </span>

                <span className="text-xs font-semibold whitespace-nowrap text-red-600 tabular-nums sm:text-sm">
                  {formatUsdKhrLine(total)}
                </span>
              </div>
            </td>
          </tr>

          {/* DEBT */}
          <tr className="border-t border-slate-200 bg-slate-50">
            <td colSpan={5} className="px-2.5 py-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-800 sm:text-sm">
                  ជំពាក់
                </span>

                <span className="text-xs font-semibold whitespace-nowrap text-red-600 tabular-nums sm:text-sm">
                  {formatUsdKhrLine(debt)}
                </span>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}