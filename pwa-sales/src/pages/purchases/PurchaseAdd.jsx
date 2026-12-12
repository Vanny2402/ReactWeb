import { useEffect, useState, useRef, useMemo } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useNavigate, useLocation } from "react-router-dom";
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
  const [draftMessage, setDraftMessage] = useState(
    draftLoad.draft ? "បានស្ដារសេចក្តីព្រាងដែលបានរក្សាទុក" : ""
  );
  const [draftError, setDraftError] = useState(draftLoad.error);
  const productNotice = location.state?.createdProductId
    ? "ផលិតផលថ្មីត្រូវបានបង្កើត។ អ្នកអាចជ្រើសរើសវាពីបញ្ជីផលិតផលបាន។"
    : "";

  // ✅ Search states
  const [searchTerm, setSearchTerm] = useState(() => draftLoad.draft?.searchTerm ?? "");
  const [showDropdown, setShowDropdown] = useState(false);

  const initialProductSet = useRef(Boolean(draftLoad.draft));

  const [form, setForm] = useState(() => ({
    supplier: "",
    productId: "",
    quantity: "",
    price: "",
    remark: "",
    purchaseDate: moment().tz("Asia/Phnom_Penh").format("YYYY-MM-DD"),
    purchaseTime: moment().tz("Asia/Phnom_Penh").format("HH:mm"),
    ...draftLoad.draft?.form,
  }));

  const saveDraft = () => {
    try {
      writeTransactionDraft(PURCHASE_DRAFT_KEY, { form, cartItems, searchTerm });
      setDraftEnabled(true);
      setDraftError("");
      setDraftMessage("សេចក្តីព្រាងត្រូវបានរក្សាទុកនៅលើឧបករណ៍នេះ");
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
      setForm({
        supplier: "",
        productId: "",
        quantity: "",
        price: "",
        remark: "",
        purchaseDate: moment().tz("Asia/Phnom_Penh").format("YYYY-MM-DD"),
        purchaseTime: moment().tz("Asia/Phnom_Penh").format("HH:mm"),
      });
      setDraftMessage("សេចក្តីព្រាងត្រូវបានលុប");
      setDraftError("");
    } catch (error) {
      console.error("Could not discard purchase draft", error);
      setDraftError("មិនអាចលុបសេចក្តីព្រាងការទិញបានទេ");
    }
  };

  // ================= LOAD PRODUCTS =================
  useEffect(() => {
    (async () => {
      try {
        const res = await getAllProducts();
        setProducts(res || []);

        if (!initialProductSet.current) {
          const params = new URLSearchParams(location.search);
          const productIdFromQuery = params.get("productId");

          if (productIdFromQuery) {
            const selected = res.find(
              p => p.id === Number(productIdFromQuery)
            );

            if (selected) {
              setForm(prev => ({
                ...prev,
                productId: productIdFromQuery,
                price: selected.purchasePrice || ""
              }));
              setSearchTerm(selected.name);
              initialProductSet.current = true;
            }
          }
        }
      } catch (err) {
        console.error("Failed to load products", err);
        alert("មិនអាចទាញយកផលិតផលបានទេ");
      }
    })();
  }, [location.search]);

  // ================= CLOSE DROPDOWN =================
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (!e.target.closest(".product-combobox")) {
        setShowDropdown(false);
      }
    };

    document.addEventListener("click", handleClickOutside);
    return () =>
      document.removeEventListener("click", handleClickOutside);
  }, []);

  // ================= HANDLE CHANGE =================
  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));

    if (name === "productId") {
      const selected = products.find(p => p.id === Number(value));
      if (selected) {
        setForm(prev => ({
          ...prev,
          price: selected.purchasePrice || ""
        }));
        setSearchTerm(selected.name);
      }
    }

    if (name === "price" && form.productId) {
      setProducts(prev =>
        prev.map(p =>
          p.id === Number(form.productId)
            ? { ...p, purchasePrice: Number(value) }
            : p
        )
      );
    }
  };

  const filteredProducts = products.filter(p =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // ================= ADD TO CART =================
  const handleAddToCart = () => {
    const product = products.find(
      p => p.id === Number(form.productId)
    );

    if (!product || !form.quantity || !form.price) {
      alert("សូមបំពេញព័ត៌មានផលិតផល ចំនួន និងតម្លៃ មុនពេលបន្ថែមទៅកន្ត្រក!");
      return;
    }

    const quantity = Number(form.quantity);
    const price = Number(form.price);
    if (!Number.isFinite(quantity) || quantity <= 0) {
      alert("ចំនួនត្រូវតែធំជាងសូន្យ");
      return;
    }

    const lineTotal = quantity * price;

    setCartItems(prev => {
      const existingIndex = prev.findIndex(
        i => i.product.id === product.id
      );

      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex].quantity = Number(
          (updated[existingIndex].quantity + quantity).toPrecision(15)
        );
        updated[existingIndex].lineTotal =
          updated[existingIndex].quantity *
          updated[existingIndex].price;
        return updated;
      }

      return [
        ...prev,
        {
          product: { id: product.id, name: product.name },
          quantity,
          price,
          lineTotal,
        },
      ];
    });

    setForm(prev => ({ ...prev, quantity: "" }));
  };

  const handleRemoveFromCart = (index) => {
    setCartItems(prev => prev.filter((_, i) => i !== index));
  };

  const handleCreateProduct = () => {
    if (!saveDraft()) return;
    navigate("/products/add", { state: { returnToPurchase: true } });
  };

  // ================= BUILD PAYLOAD =================
  const buildPurchasePayload = () => {
    const totalPrice = cartItems.reduce(
      (sum, i) => sum + i.lineTotal,
      0
    );

    const combinedDateTime = moment
      .tz(
        `${form.purchaseDate} ${form.purchaseTime}`,
        "YYYY-MM-DD HH:mm",
        "Asia/Phnom_Penh"
      )
      .format("YYYY-MM-DDTHH:mm:ssZ");

    return {
      supplier: form.supplier,
      remark: form.remark,
      totalPrice,
      createdAt: combinedDateTime,
      items: cartItems.map(i => ({
        product: { id: i.product.id },
        quantity: i.quantity,
        price: i.price,
        lineTotal: i.lineTotal,
      })),
    };
  };

  const handleSave = async () => {
    if (cartItems.length === 0) {
      alert("មិនអាចរក្សាទុកបានទេ ព្រោះអ្នកមិនបានបន្ថែមទំនិញទៅកន្ត្រក!");
      return;
    }

    setSaving(true);
    try {
      await createPurchase(buildPurchasePayload());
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
      navigate("/purchases");
    } catch (err) {
      console.error("Save failed", err);
      alert("បញ្ហាក្នុងការបញ្ចូលទិញ");
      setSaving(false);
    }
  };

  const formatCurrency = (value) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(value);

  const cartGrandTotal = useMemo(
    () => cartItems.reduce((sum, i) => sum + i.lineTotal, 0),
    [cartItems]
  );

  // ================= UI =================
  return (
    <div className="mx-auto max-w-3xl space-y-4 px-3 py-4 sm:p-6">
      {draftMessage && (
        <p role="status" className="rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
          {draftMessage}
        </p>
      )}
      {draftError && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {draftError}
        </p>
      )}
      {productNotice && (
        <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">
          {productNotice}
        </p>
      )}

      {/* Supplier */}
      <input
        type="text"
        lang="km"
        inputMode="text"
        name="supplier"
        value={form.supplier}
        onChange={handleChange}
        placeholder="អ្នកផ្គត់ផ្គង់"
        className="min-h-11 w-full rounded border px-3 py-2"
      />

      {/* Date & Time */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          type="date"
          lang="en"
          name="purchaseDate"
          value={form.purchaseDate}
          onChange={handleChange}
          className="min-h-11 w-full min-w-0 rounded border px-3 py-2"
        />
        <input
          type="time"
          lang="en"
          name="purchaseTime"
          value={form.purchaseTime}
          onChange={handleChange}
          className="min-h-11 w-full min-w-0 rounded border px-3 py-2"
        />
      </div>

      {/* SEARCHABLE PRODUCT */}
      <div className="relative product-combobox">
        <input
          type="text"
          lang="km"
          inputMode="text"
          placeholder="ស្វែងរកផលិតផល..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setShowDropdown(true);
          }}
          onFocus={() => setShowDropdown(true)}
          className="min-h-11 w-full min-w-0 rounded border px-3 py-2"
        />

        {showDropdown && searchTerm && (
          <ul className="absolute z-10 w-full bg-white border rounded mt-1 max-h-60 overflow-y-auto shadow">
            {filteredProducts.length > 0 ? (
              filteredProducts.map(p => (
                <li
                  key={p.id}
                  onClick={() => {
                    setForm(prev => ({
                      ...prev,
                      productId: p.id,
                      price: p.purchasePrice || ""
                    }));
                    setSearchTerm(p.name);
                    setShowDropdown(false);
                  }}
                  className="flex min-h-11 cursor-pointer items-center px-3 py-2 hover:bg-blue-100"
                >
                  {p.name}
                </li>
              ))
            ) : (
              <li className="px-3 py-2 text-gray-400">
                មិនមានផលិតផល
              </li>
            )}
          </ul>
        )}
      </div>
      <button
        type="button"
        onClick={handleCreateProduct}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-indigo-200 px-3 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 sm:w-auto"
      >
        + បង្កើតផលិតផលថ្មី
      </button>

      {/* Quantity & Price */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <NumericKeypadInput
          name="quantity"
          value={form.quantity}
          onChange={handleChange}
          type="number"
          step="any"
          lang="en"
          inputMode="decimal"
          placeholder="ចំនួន"
          className="min-h-11 w-full min-w-0 rounded border px-3 py-2"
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
          className="min-h-11 w-full min-w-0 rounded border px-3 py-2"
        />
      </div>

      {/* Add to Cart */}
      <div className="text-right">
        <button
          onClick={handleAddToCart}
          className="min-h-11 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          🛒 បន្ថែមទៅកន្ត្រក
        </button>
      </div>

      {/* ================= CART TABLE ================= */}
      {cartItems.length > 0 && (
        <>
          <div className="space-y-3 sm:hidden">
            {cartItems.map((item, idx) => (
              <article key={`${item.product.id}-${idx}`} className="rounded-xl border bg-white p-3 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="min-w-0 break-words font-semibold">{item.product.name}</h3>
                  <button
                    type="button"
                    onClick={() => handleRemoveFromCart(idx)}
                    className="min-h-11 shrink-0 rounded-lg bg-red-50 px-3 text-sm font-semibold text-red-700"
                  >
                    លុប
                  </button>
                </div>
                <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
                  <div>
                    <dt className="text-gray-500">ចំនួន</dt>
                    <dd className="font-medium">{item.quantity}</dd>
                  </div>
                  <div>
                    <dt className="text-gray-500">តម្លៃ</dt>
                    <dd className="font-medium">{formatCurrency(item.price)}</dd>
                  </div>
                  <div className="col-span-2 border-t pt-2">
                    <dt className="text-gray-500">សរុប</dt>
                    <dd className="font-semibold">{formatCurrency(item.lineTotal)}</dd>
                  </div>
                </dl>
              </article>
            ))}
            <div className="flex items-center justify-between rounded-xl bg-gray-100 p-3 font-semibold">
              <span>សរុបការទិញ</span>
              <span>{formatCurrency(cartGrandTotal)}</span>
            </div>
          </div>

          <div className="hidden overflow-x-auto sm:block">
            <table className="mt-4 w-full min-w-[34rem] border">
              <thead>
                <tr className="bg-gray-100">
                  <th className="border px-2 py-1">ផលិតផល</th>
                  <th className="border px-2 py-1">ចំនួន</th>
                  <th className="border px-2 py-1">តម្លៃ</th>
                  <th className="border px-2 py-1">សរុប</th>
                  <th className="border px-2 py-1">លុប</th>
                </tr>
              </thead>
              <tbody>
                {cartItems.map((item, idx) => (
                  <tr key={idx}>
                    <td className="border px-2 py-1">{item.product.name}</td>
                    <td className="border px-2 py-1">{item.quantity}</td>
                    <td className="border px-2 py-1">{formatCurrency(item.price)}</td>
                    <td className="border px-2 py-1">{formatCurrency(item.lineTotal)}</td>
                    <td className="border px-2 py-1 text-center">
                      <button
                        type="button"
                        onClick={() => handleRemoveFromCart(idx)}
                        className="min-h-11 rounded bg-red-500 px-3 text-white hover:bg-red-600"
                      >
                        លុប
                      </button>
                    </td>
                  </tr>
                ))}
                <tr className="bg-gray-50 font-semibold">
                  <td colSpan={3} className="border px-2 py-2 text-left">
                    សរុប:
                  </td>
                  <td className="border px-2 py-2 text-left">
                    {formatCurrency(cartGrandTotal)}
                  </td>
                  <td className="border px-2 py-1" />
                </tr>
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Remark */}
      <input
        type="text"
        lang="km"
        inputMode="text"
        name="remark"
        value={form.remark}
        onChange={handleChange}
        placeholder="ចំណាំ"
        className="min-h-11 w-full rounded border px-3 py-2"
      />

      {/* Save / Back */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:justify-end sm:gap-3">
        {draftEnabled && (
          <button
            type="button"
            onClick={discardDraft}
            className="min-h-11 w-full rounded bg-red-100 px-3 py-2 text-red-700 sm:w-auto"
          >
            លុបសេចក្តីព្រាង
          </button>
        )}
        <button
          type="button"
          onClick={saveDraft}
          className="min-h-11 w-full rounded bg-blue-100 px-3 py-2 text-blue-800 sm:w-auto"
        >
          រក្សាទុកសេចក្តីព្រាង
        </button>
        <button
          onClick={() => navigate(-1)}
          className="min-h-11 w-full rounded bg-gray-300 px-3 py-2 text-gray-800 sm:w-auto"
        >
          ថយក្រោយ
        </button>
        <button
          onClick={handleSave}
          disabled={saving || cartItems.length === 0}
          className={`min-h-11 w-full rounded px-3 py-2 text-white sm:w-auto ${
            cartItems.length === 0
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-green-600 hover:bg-green-700"
          }`}
        >
          {saving ? "កំពុងរក្សាទុក..." : "រក្សាទុក"}
        </button>
      </div>
    </div>
  );
}
