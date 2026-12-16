import { useEffect, useState, useRef, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useLocation } from "react-router-dom";
import { FiPlus } from "react-icons/fi";
import NumericKeypadInput from "../../components/NumericKeypadInput";
import { createPurchase } from "../../api/purchaseApi.js";
import { getAllProducts } from "../../api/productApi.js";
import {
  clearTransactionDraft,
  readTransactionDraft,
  writeTransactionDraft,
} from "../../utils/transactionDraft";
import moment from "moment-timezone";

const PURCHASE_DRAFT_KEY = "myinvoice.purchase-draft";
const TIMEZONE = "Asia/Phnom_Penh";

const inputClassName =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm text-slate-800 shadow-2xs transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none";

function createInitialForm(override = {}) {
  return {
    supplier: "",
    productId: "",
    quantity: "",
    price: "",
    remark: "",
    purchaseDate: moment().tz(TIMEZONE).format("YYYY-MM-DD"),
    purchaseTime: moment().tz(TIMEZONE).format("HH:mm"),
    ...override,
  };
}

export default function PurchaseAdd() {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [draftLoad] = useState(() => {
    try {
      return { draft: readTransactionDraft(PURCHASE_DRAFT_KEY), error: "" };
    } catch (error) {
      console.error("Could not load purchase draft", error);
      return { draft: null, error: "មិនអាចផ្ទុកសេចក្តីព្រាងការទិញបានទេ" };
    }
  });

  const [products, setProducts] = useState([]);
  const [cartItems, setCartItems] = useState(() => draftLoad.draft?.cartItems ?? []);
  const [saving, setSaving] = useState(false);
  const [draftEnabled, setDraftEnabled] = useState(Boolean(draftLoad.draft));
  const [draftError, setDraftError] = useState(draftLoad.error);
  const [submitError, setSubmitError] = useState("");

  // Search states
  const [searchTerm, setSearchTerm] = useState(() => draftLoad.draft?.searchTerm ?? "");
  const [showDropdown, setShowDropdown] = useState(false);

  const initialProductSet = useRef(Boolean(draftLoad.draft));
  const [form, setForm] = useState(() => createInitialForm(draftLoad.draft?.form));

  const saveDraft = () => {
    try {
      writeTransactionDraft(PURCHASE_DRAFT_KEY, { form, cartItems, searchTerm });
      setDraftEnabled(true);
      setDraftError("");
      return true;
    } catch (error) {
      console.error("Could not save purchase draft", error);
      setDraftError("មិនអាចរក្សាទុកសេចក្តីព្រាងការទិញបានទេ");
      return false;
    }
  };

  useEffect(() => {
    if (!draftEnabled) return undefined;

    const timer = setTimeout(() => {
      try {
        writeTransactionDraft(PURCHASE_DRAFT_KEY, { form, cartItems, searchTerm });
        setDraftError("");
      } catch (error) {
        console.error("Could not autosave purchase draft", error);
        setDraftError("មិនអាចរក្សាទុកសេចក្តីព្រាងការទិញបានទេ");
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [draftEnabled, form, cartItems, searchTerm]);

  const discardDraft = () => {
    if (!window.confirm("តើអ្នកចង់លុបសេចក្តីព្រាងការទិញនេះមែនទេ?")) return;

    try {
      clearTransactionDraft(PURCHASE_DRAFT_KEY);
      setDraftEnabled(false);
      setCartItems([]);
      setSearchTerm("");
      setSubmitError("");
      setForm(createInitialForm());
      setDraftError("");
    } catch (error) {
      console.error("Could not discard purchase draft", error);
      setDraftError("មិនអាចលុបសេចក្តីព្រាងការទិញបានទេ");
    }
  };

  // ================= LOAD PRODUCTS =================
  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const res = await getAllProducts();
        if (!active) return;
        const list = Array.isArray(res) ? res : [];
        setProducts(list);

        if (!initialProductSet.current) {
          const params = new URLSearchParams(location.search);
          const productIdFromQuery = params.get("productId");

          if (productIdFromQuery) {
            const selected = list.find((p) => Number(p.id) === Number(productIdFromQuery));
            if (selected) {
              setForm((prev) => ({
                ...prev,
                productId: String(selected.id),
                price:
                  selected.purchasePrice !== undefined && selected.purchasePrice !== null
                    ? String(selected.purchasePrice)
                    : "",
              }));
              setSearchTerm(selected.name);
              initialProductSet.current = true;
            }
          }
        }
      } catch (err) {
        console.error("Failed to load products", err);
        if (active) {
          alert("មិនអាចទាញយកផលិតផលបានទេ");
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [location.search]);

  // ================= CLOSE DROPDOWN =================
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".product-combobox")) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  // ================= HANDLE CHANGE =================
  const handleChange = (e) => {
    const { name, value } = e.target;
    setSubmitError("");

    if (name === "productId") {
      const selected = products.find((p) => Number(p.id) === Number(value));
      setForm((prev) => ({
        ...prev,
        productId: value,
        price:
          selected && selected.purchasePrice !== undefined && selected.purchasePrice !== null
            ? String(selected.purchasePrice)
            : prev.price,
      }));
      if (selected) {
        setSearchTerm(selected.name);
      }
      return;
    }

    setForm((prev) => ({ ...prev, [name]: value }));

    if (name === "price" && form.productId && value !== "") {
      const numericPrice = Number(value);
      if (Number.isFinite(numericPrice)) {
        setProducts((prev) =>
          prev.map((p) =>
            Number(p.id) === Number(form.productId)
              ? { ...p, purchasePrice: numericPrice }
              : p
          )
        );
      }
    }
  };

  const handleSelectProduct = (product) => {
    setForm((prev) => ({
      ...prev,
      productId: String(product.id),
      price:
        product.purchasePrice !== undefined && product.purchasePrice !== null
          ? String(product.purchasePrice)
          : prev.price,
    }));
    setSearchTerm(product.name);
    setShowDropdown(false);
    setSubmitError("");
  };

  const filteredProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return products;
    return products.filter((p) => (p.name || "").toLowerCase().includes(query));
  }, [products, searchTerm]);

  // ================= ADD TO CART =================
  const handleAddToCart = () => {
    const product = products.find((p) => Number(p.id) === Number(form.productId));

    if (!product || form.quantity === "" || form.price === "") {
      alert("សូមបំពេញព័ត៌មានផលិតផល ចំនួន និងតម្លៃ មុនពេលបន្ថែមទៅកន្ត្រក!");
      return;
    }

    const quantity = Number(form.quantity);
    const price = Number(form.price);

    if (!Number.isFinite(quantity) || quantity <= 0) {
      alert("ចំនួនត្រូវតែធំជាងសូន្យ");
      return;
    }

    if (!Number.isFinite(price) || price < 0) {
      alert("តម្លៃមិនត្រឹមត្រូវ");
      return;
    }

    const lineTotal = quantity * price;

    setCartItems((prev) => {
      const existingIndex = prev.findIndex((i) => Number(i.product.id) === Number(product.id));

      if (existingIndex >= 0) {
        return prev.map((item, idx) => {
          if (idx !== existingIndex) return item;
          const nextQty = Number((item.quantity + quantity).toPrecision(15));
          return {
            ...item,
            quantity: nextQty,
            price,
            lineTotal: nextQty * price,
          };
        });
      }

      return [
        ...prev,
        {
          product: { id: Number(product.id), name: product.name },
          quantity,
          price,
          lineTotal,
        },
      ];
    });

    setForm((prev) => ({ ...prev, quantity: "" }));
  };

  const handleRemoveFromCart = (index) => {
    setCartItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleCreateProduct = () => {
    if (!saveDraft()) return;
    navigate("/products/add", { state: { returnToPurchase: true } });
  };

  const buildPurchasePayload = () => {
    const combinedDateTime = moment
      .tz(
        `${form.purchaseDate} ${form.purchaseTime}`,
        "YYYY-MM-DD HH:mm",
        TIMEZONE
      )
      .format("YYYY-MM-DDTHH:mm:ssZ");

    return {
      supplier: form.supplier,
      remark: form.remark,
      createdAt: combinedDateTime,
      items: cartItems.map((i) => ({
        productId: i.product.id,
        quantity: i.quantity,
        price: i.price,
      })),
    };
  };

  const handleSave = async () => {
    if (cartItems.length === 0) {
      alert("មិនអាចរក្សាទុកបានទេ ព្រោះអ្នកមិនបានបន្ថែមទំនិញទៅកន្ត្រក!");
      return;
    }

    setSaving(true);
    setSubmitError("");

    const payload = buildPurchasePayload();

    try {
      await createPurchase(payload);

      try {
        clearTransactionDraft(PURCHASE_DRAFT_KEY);
      } catch (draftClearError) {
        console.error("Purchase saved, but draft could not be cleared", draftClearError);
        window.alert("ការទិញបានរក្សាទុក ប៉ុន្តែមិនអាចលុបសេចក្តីព្រាងបានទេ");
      }

      setDraftEnabled(false);
      await queryClient.invalidateQueries({ queryKey: ["products"] });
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
      navigate("/purchases");
    } catch (err) {
      const serverMessage =
        err?.response?.data?.message ||
        err?.response?.data?.error ||
        (typeof err?.response?.data === "string" ? err.response.data : "");
      console.error("Save failed", {
        status: err?.response?.status,
        serverMessage,
        payload,
        error: err,
      });
      setSubmitError(
        serverMessage
          ? `បញ្ហាក្នុងការបញ្ចូលទិញ (${err?.response?.status || 500}): ${serverMessage}`
          : `បញ្ហាក្នុងការបញ្ចូលទិញ (${err?.response?.status || 500})`
      );
      alert("បញ្ហាក្នុងការបញ្ចូលទិញ");
      setSaving(false);
    }
  };

  const formatCurrency = (value) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(Number(value) || 0);

  const cartGrandTotal = useMemo(
    () => cartItems.reduce((sum, i) => sum + Number(i.lineTotal || 0), 0),
    [cartItems]
  );

  // ================= UI =================
  return (
    <div className="mx-auto w-full max-w-4xl space-y-2.5 px-2.5 py-2.5 sm:px-5 sm:py-4">
      {(draftError || submitError) && (
        <p
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 sm:text-sm"
        >
          {submitError || draftError}
        </p>
      )}

      {/* Supplier & Date/Time Card */}
      <section className="space-y-2.5 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-xs font-bold tracking-wide text-slate-800 sm:text-sm">
            ព័ត៌មានការទិញ
          </h2>
          <button
            type="button"
            onClick={handleCreateProduct}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 transition-colors hover:bg-indigo-100 active:scale-95"
          >
            <FiPlus size={14} />
            <span>បង្កើតផលិតផលថ្មី</span>
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-12">
          <input
            type="text"
            lang="km"
            inputMode="text"
            name="supplier"
            value={form.supplier}
            onChange={handleChange}
            placeholder="អ្នកផ្គត់ផ្គង់"
            className={`${inputClassName} md:col-span-6`}
          />

          <div className="grid grid-cols-2 gap-2 md:col-span-6">
            <input
              type="date"
              lang="en"
              name="purchaseDate"
              value={form.purchaseDate}
              onChange={handleChange}
              className={`${inputClassName} tabular-nums`}
            />
            <input
              type="time"
              lang="en"
              name="purchaseTime"
              value={form.purchaseTime}
              onChange={handleChange}
              className={`${inputClassName} tabular-nums`}
            />
          </div>
        </div>
      </section>

      {/* Product & Quantity/Price Card */}
      <section className="space-y-2.5 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs sm:p-4">
        <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-12">
          {/* SEARCHABLE PRODUCT */}
          <div className="product-combobox relative min-w-0 lg:col-span-6">
            <input
              type="text"
              lang="km"
              inputMode="text"
              placeholder="ស្វែងរកផលិតផល..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setForm((prev) => ({ ...prev, productId: "" }));
                setShowDropdown(true);
              }}
              onFocus={() => setShowDropdown(true)}
              className={inputClassName}
            />

            {showDropdown && searchTerm.trim() !== "" && (
              <ul className="absolute z-30 mt-1 max-h-52 w-full overflow-y-auto rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
                {filteredProducts.length > 0 ? (
                  filteredProducts.map((p) => (
                    <li
                      key={p.id}
                      onClick={() => handleSelectProduct(p)}
                      className="cursor-pointer px-3.5 py-2 text-xs text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-700 sm:text-sm"
                    >
                      {p.name}
                    </li>
                  ))
                ) : (
                  <li className="px-3.5 py-2 text-xs text-slate-400 sm:text-sm">
                    មិនមានផលិតផល
                  </li>
                )}
              </ul>
            )}
          </div>

          {/* Quantity & Price */}
          <div className="grid grid-cols-2 gap-2 lg:col-span-6">
            <NumericKeypadInput
              name="quantity"
              value={form.quantity}
              onChange={handleChange}
              type="number"
              step="any"
              lang="en"
              inputMode="decimal"
              placeholder="ចំនួន"
              className={`${inputClassName} tabular-nums`}
            />
            <NumericKeypadInput
              name="price"
              value={form.price}
              onChange={handleChange}
              type="number"
              step="0.01"
              lang="en"
              inputMode="decimal"
              placeholder="តម្លៃ"
              className={`${inputClassName} font-medium tabular-nums`}
            />
          </div>
        </div>

        {/* Full-width Add to Cart button */}
        <button
          type="button"
          onClick={handleAddToCart}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-blue-700 active:scale-[0.99]"
        >
          <span>🛒 បន្ថែមទៅកន្ត្រក</span>
        </button>
      </section>

      {/* ================= CART TABLE (NO PRE-DEFINED SPACE) ================= */}
      {cartItems.length > 0 && (
        <section className="w-full overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
          <table className="w-full table-fixed border-collapse text-left text-[11px] sm:text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-slate-700">
                <th className="w-[34%] border-r border-slate-200 px-2 py-2 font-semibold sm:px-3">ផលិតផល</th>
                <th className="w-[14%] border-r border-slate-200 px-1.5 py-2 font-semibold sm:px-3">ចំនួន</th>
                <th className="w-[18%] border-r border-slate-200 px-1.5 py-2 font-semibold sm:px-3">តម្លៃ</th>
                <th className="w-[20%] border-r border-slate-200 px-1.5 py-2 font-semibold sm:px-3">សរុប</th>
                <th className="w-[14%] px-1 py-2 text-center font-semibold sm:px-2">លុប</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {cartItems.map((item, idx) => (
                <tr key={item.product.id ?? idx} className="transition-colors hover:bg-slate-50/80">
                  <td className="border-r border-slate-200 px-2 py-1.5 font-medium break-words text-slate-800 sm:px-3 sm:py-2">
                    {item.product.name}
                  </td>
                  <td className="border-r border-slate-200 px-1.5 py-1.5 break-words text-slate-700 tabular-nums sm:px-3 sm:py-2">
                    {item.quantity}
                  </td>
                  <td className="border-r border-slate-200 px-1.5 py-1.5 break-words text-slate-700 tabular-nums sm:px-3 sm:py-2">
                    {formatCurrency(item.price)}
                  </td>
                  <td className="border-r border-slate-200 px-1.5 py-1.5 font-medium break-words text-slate-900 tabular-nums sm:px-3 sm:py-2">
                    {formatCurrency(item.lineTotal)}
                  </td>
                  <td className="px-1 py-1.5 text-center sm:px-2 sm:py-2">
                    <button
                      type="button"
                      onClick={() => handleRemoveFromCart(idx)}
                      className="rounded-lg bg-red-500 px-2 py-1 text-[11px] font-semibold text-white transition hover:bg-red-600 active:scale-95 sm:px-2.5 sm:text-xs"
                    >
                      លុប
                    </button>
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-semibold text-slate-900">
                <td colSpan={3} className="border-r border-slate-200 px-2 py-2 text-left sm:px-3">
                  សរុប:
                </td>
                <td className="border-r border-slate-200 px-1.5 py-2 text-left break-words text-blue-700 tabular-nums sm:px-3">
                  {formatCurrency(cartGrandTotal)}
                </td>
                <td className="px-1 py-2 sm:px-2" />
              </tr>
            </tbody>
          </table>
        </section>
      )}

      {/* Remark & Action Buttons Card */}
      <section className="space-y-2.5 rounded-2xl border border-slate-200/90 bg-white p-3 shadow-2xs sm:p-4">
        <input
          type="text"
          lang="km"
          inputMode="text"
          name="remark"
          value={form.remark}
          onChange={handleChange}
          placeholder="ចំណាំ"
          className={inputClassName}
        />

        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:justify-end sm:gap-2.5">
            {draftEnabled && (
              <button
                type="button"
                onClick={discardDraft}
                className="rounded-xl bg-red-100 px-3.5 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-200 active:scale-[0.99] sm:text-sm"
              >
                លុបព្រាង
              </button>
            )}
            <button
              type="button"
              onClick={saveDraft}
              className="rounded-xl bg-blue-100 px-3.5 py-2 text-xs font-semibold text-blue-800 transition hover:bg-blue-200 active:scale-[0.99] sm:text-sm"
            >
              ព្រាងទុក
            </button>
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="rounded-xl bg-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-800 transition hover:bg-slate-300 active:scale-[0.99] sm:text-sm"
            >
              ថយក្រោយ
            </button>
          </div>

          <button
            type="button"
            onClick={handleSave}
            disabled={saving || cartItems.length === 0}
            className={`w-full rounded-xl px-4 py-2.5 text-xs font-semibold text-white shadow-2xs transition active:scale-[0.99] sm:px-5 sm:text-sm ${
              cartItems.length === 0
                ? "cursor-not-allowed bg-slate-400"
                : "bg-green-600 hover:bg-green-700"
            }`}
          >
            {saving ? "កំពុងរក្សាទុក..." : "រក្សាទុក"}
          </button>
        </div>
      </section>
    </div>
  );
}