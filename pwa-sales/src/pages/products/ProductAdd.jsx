import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { FiArrowLeft } from "react-icons/fi";
import { createProduct } from "../../api/productApi";
import NumericKeypadInput from "../../components/NumericKeypadInput";

function parsePrice(value) {
  const trimmed = String(value ?? "").trim();
  if (!trimmed) return null;
  const n = Number(trimmed.replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : null;
}

const fieldClassName =
  "w-full rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm text-slate-800 shadow-2xs transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none";

export default function ProductAdd() {
  const nav = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [name, setName] = useState("");
  const [productColor, setProductColor] = useState("");
  const [purchasePrice, setPriceIn] = useState("");
  const [price, setSalePrice] = useState("");
  const [productType, setProductType] = useState("");
  const [remark, setRemark] = useState("");
  const [alternativeNames, setAlternativeNames] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSave(e) {
    e.preventDefault();
    if (!productType) {
      alert("សូមជ្រើសរើសប្រភេទទំនិញ!");
      return;
    }

    const purchase = parsePrice(purchasePrice);
    const sale = parsePrice(price);
    if (purchase == null || sale == null) {
      alert("សូមបញ្ចូលតម្លៃឱ្យបានត្រឹមត្រូវ (លេខប៉ុណ្ណោះ)");
      return;
    }

    setLoading(true);
    try {
      const createdProduct = await createProduct({
        name,
        productColor,
        productType,
        remark,
        alternativeNames,
        purchasePrice: purchase,
        price: sale,
      });

      await queryClient.invalidateQueries({ queryKey: ["products"] });
      if (location.state?.returnToPurchase) {
        nav("/purchases/add", {
          replace: true,
          state: { createdProductId: createdProduct?.id },
        });
      } else {
        nav("/products");
      }
    } catch (err) {
      console.error(err);
      alert("មិនអាចបញ្ចូលទំនិញបានទេ!");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-xl px-3 py-4 pb-24 sm:px-6 sm:py-6">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <button
            type="button"
            onClick={() => nav(-1)}
            aria-label="ត្រឡប់ក្រោយ"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100 active:scale-95"
          >
            <FiArrowLeft size={18} />
          </button>
          <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
            បង្កើតផលិតផលថ្មី
          </h1>
        </div>

        <form className="space-y-4" onSubmit={handleSave}>
          <input
            id="product-name"
            type="text"
            aria-label="ឈ្មោះផលិតផល"
            placeholder="ឈ្មោះផលិតផល *"
            className={fieldClassName}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />

          {/* ✅ Dropdown for productType */}
          <select
            id="product-type"
            aria-label="ប្រភេទផលិតផល"
            className={fieldClassName}
            value={productType}
            onChange={(e) => setProductType(e.target.value)}
            required
          >
            <option value="">ជ្រើសរើសប្រភេទ *</option>
            <option value="ឡេ">ឡេ</option>
            <option value="សាប៊ួ">សាប៊ួ</option>
            <option value="ហ្វូម">ហ្វូម</option>
            <option value="ម្សៅ">ម្សៅ</option>
            <option value="ម៉ាស">ម៉ាស</option>
            <option value="សេរ៉ូម">សេរ៉ូម</option>
            <option value="ស្ក្រាប់">ស្ក្រាប់</option>
            <option value="ស្ប៉ា">ស្ប៉ា</option>
            <option value="ក្រែម">ក្រែម</option>
            <option value="ប្រេង">ប្រេង</option>
            <option value="ទឹកអនាម័យ">ទឹកអនាម័យ</option>
            <option value="ទឹកអប់">ទឹកអប់</option>
            <option value="ផ្សេងៗ">ផ្សេងៗ</option>
          </select>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <NumericKeypadInput
              id="purchase-price"
              name="purchasePrice"
              type="number"
              step="0.01"
              min="0"
              inputMode="decimal"
              lang="en"
              aria-label="តម្លៃទិញចូល"
              placeholder="តម្លៃទិញចូល *"
              className={`${fieldClassName} tabular-nums`}
              value={purchasePrice}
              onChange={(e) => setPriceIn(e.target.value)}
              required
            />

            <NumericKeypadInput
              id="sale-price"
              name="price"
              type="number"
              step="0.01"
              min="0"
              inputMode="decimal"
              lang="en"
              aria-label="តម្លៃលក់ចេញ"
              placeholder="តម្លៃលក់ចេញ *"
              className={`${fieldClassName} tabular-nums`}
              value={price}
              onChange={(e) => setSalePrice(e.target.value)}
              required
            />
          </div>

          <input
            id="product-color"
            type="text"
            aria-label="ពណ៌ផលិតផល"
            placeholder="ពណ៌ផលិតផល"
            className={fieldClassName}
            value={productColor}
            onChange={(e) => setProductColor(e.target.value)}
          />

          <input
            id="product-remark"
            type="text"
            aria-label="ចំណាំ"
            placeholder="ចំណាំ"
            className={fieldClassName}
            value={remark}
            onChange={(e) => setRemark(e.target.value)}
          />

          <input
            id="product-alternative-names"
            type="text"
            aria-label="ឈ្មោះហៅផ្សេងៗ"
            placeholder="ឈ្មោះហៅផ្សេងៗ (បំបែកដោយក្បៀស)"
            maxLength={500}
            className={fieldClassName}
            value={alternativeNames}
            onChange={(e) => setAlternativeNames(e.target.value)}
          />

          <button
            type="submit"
            className="mt-2 w-full rounded-xl bg-blue-600 py-3 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50"
            disabled={loading}
          >
            {loading ? "កំពុងរក្សាទុក..." : "រក្សាទុក"}
          </button>
        </form>
      </div>
    </div>
  );
}