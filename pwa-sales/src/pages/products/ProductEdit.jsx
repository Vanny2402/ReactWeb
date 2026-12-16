import { useCallback, useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { getProductById, updateProduct } from "../../api/productApi";
import NumericKeypadInput from "../../components/NumericKeypadInput";
import { FiLoader } from "react-icons/fi";

const inputClassName =
  "w-full min-w-0 rounded-xl border border-slate-200 bg-slate-50/50 px-3.5 py-2.5 text-sm text-slate-800 shadow-2xs transition focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none";

const labelClassName =
  "text-sm font-semibold text-slate-700 sm:w-32 sm:shrink-0";

const rowClassName =
  "flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3";

export default function ProductModify() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    name: "",
    price: "",
    productType: "",
    stock: "",
    remark: "",
    productColor: "",
    purchasePrice: "",
    alternativeNames: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const fetchProduct = useCallback(async () => {
    try {
      const res = await getProductById(id);
      setForm(res);
    } catch (err) {
      console.error(err);
      alert("Failed to load product");
      navigate("/products");
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    fetchProduct();
  }, [fetchProduct]);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prevForm) => ({ ...prevForm, [name]: value }));
  }

  async function handleSave() {
    if (!form.productType) {
      alert("សូមជ្រើសរើសប្រភេទទំនិញ!");
      return;
    }

    setSaving(true);
    try {
      await updateProduct(id, form);
      await queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({
        queryKey: ["product-sales-history"],
        refetchType: "none",
      });
      queryClient.invalidateQueries({
        queryKey: ["product-purchase-history"],
        refetchType: "none",
      });
      navigate("/products");
    } catch (err) {
      console.error(err);
      alert("Error updating product");
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center p-4 text-slate-600">
        <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
          <FiLoader className="animate-spin text-indigo-600" size={22} />
          <span className="text-sm font-medium">កំពុងផ្ទុក...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg px-3 py-4 pb-24 sm:px-4 sm:py-6">
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs sm:p-6">
        <h1 className="mb-5 text-center text-lg font-bold tracking-tight text-slate-800 sm:text-xl">
          កែប្រែទំនិញ
        </h1>

        <div className="space-y-3.5">
          <div className={rowClassName}>
            <input
              id="name"
              className={inputClassName}
              name="name"
              value={form.name ?? ""}
              onChange={handleChange}
              placeholder="ឈ្មោះផលិតផល"
            />
          </div>

          <div className={rowClassName}>
            <NumericKeypadInput
              id="price"
              className={`${inputClassName} tabular-nums`}
              name="price"
              value={form.price ?? ""}
              onChange={handleChange}
              placeholder="តម្លៃលក់"
              type="number"
              step="0.01"
              lang="en"
              inputMode="decimal"
            />
          </div>

          <div className={rowClassName}>
            <select
              id="productType"
              className={inputClassName}
              name="productType"
              value={form.productType ?? ""}
              onChange={handleChange}
              required
            >
              <option value=""> ជ្រើសរើសប្រភេទ </option>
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
          </div>

          <div className={rowClassName}>
            <input
              id="productColor"
              className={inputClassName}
              name="productColor"
              value={form.productColor ?? ""}
              onChange={handleChange}
              placeholder="ពណ៌"
              type="text"
            />
          </div>

          <div className={rowClassName}>
            <NumericKeypadInput
              id="purchasePrice"
              className={`${inputClassName} tabular-nums`}
              name="purchasePrice"
              value={form.purchasePrice ?? ""}
              onChange={handleChange}
              placeholder="តម្លៃទិញចូល"
              type="number"
              step="any"
              lang="en"
              inputMode="decimal"
            />
          </div>

          <div className={rowClassName}>
            <NumericKeypadInput
              id="stock"
              className={`${inputClassName} tabular-nums`}
              name="stock"
              value={form.stock ?? ""}
              onChange={handleChange}
              placeholder="ចំនួនស្តុក"
              type="number"
              step="any"
              lang="en"
              inputMode="decimal"
            />
          </div>

          <div className={rowClassName}>
            <input
              id="remark"
              className={inputClassName}
              name="remark"
              value={form.remark ?? ""}
              onChange={handleChange}
              placeholder="ចំណាំ"
            />
          </div>

          <div className={rowClassName}>
            <label htmlFor="alternativeNames" className={labelClassName}>
              ឈ្មោះហៅផ្សេងៗ
            </label>
            <input
              id="alternativeNames"
              className={inputClassName}
              name="alternativeNames"
              maxLength={500}
              value={form.alternativeNames ?? ""}
              onChange={handleChange}
              placeholder="ឈ្មោះហៅផ្សេងៗ (បំបែកដោយក្បៀស)"
            />
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-6 flex gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex-1 rounded-xl bg-slate-200 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-slate-300 active:scale-[0.99]"
          >
            ថយក្រោយ
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="flex-1 rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-2xs transition hover:bg-blue-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? "កំពុងផ្ទុក..." : "រក្សាទុក"}
          </button>
        </div>
      </div>
    </div>
  );
}