import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { getCustomerById, updateCustomer } from "../../api/customerApi";
import { FiLoader, FiSave } from "react-icons/fi";

const COMPANY_OPTIONS = ["បាយ័ន", "អ៊ិនជា", "ស៊ីបុង", "ខាងក្រៅ"];

export default function CustomerEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const customerId = Number(id);

  const [customer, setCustomer] = useState(null);
  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    company: COMPANY_OPTIONS[0],
    customerGroup: "",
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadCustomer = async () => {
      if (!id || Number.isNaN(customerId)) {
        setError("❌ Invalid customer ID");
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const data = await getCustomerById(customerId);
        if (!data) {
          setError("❌ Customer not found");
          return;
        }
        setCustomer(data);
        setForm({
          name: data.name || "",
          phone: data.phone || "",
          address: data.address || "",
          company: COMPANY_OPTIONS.includes(data.company)
            ? data.company
            : COMPANY_OPTIONS[0],
          customerGroup: data.customerGroup || "",
        });
      } catch (err) {
        console.error(err);
        setError("❌ មិនអាចទាញព័ត៌មានអតិថិជនបានទេ!");
      } finally {
        setLoading(false);
      }
    };
    loadCustomer();
  }, [id, customerId]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!id || Number.isNaN(customerId)) {
      setError("❌ Invalid customer ID");
      return;
    }
    try {
      setSaving(true);
      await updateCustomer(customerId, form);
      await queryClient.invalidateQueries({
        queryKey: ["customers"],
        refetchType: "none",
      });
      alert("✅ កែប្រែជោគជ័យ!");
      navigate("/customers");
    } catch (err) {
      console.error(err);
      setError("❌ មិនអាចកែប្រែអតិថិជនបានទេ!");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center min-h-[60vh] text-gray-500 gap-2">
        <FiLoader className="animate-spin text-blue-600" size={28} />
        <span className="text-sm font-medium">កំពុងផ្ទុក...</span>
      </div>
    );
  }

  if (error && !customer) {
    return (
      <div className="max-w-md mx-auto mt-8 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
        {error}
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="max-w-md mx-auto mt-8 p-4 rounded-xl bg-gray-50 border border-gray-200 text-gray-700 text-sm">
        រកមិនឃើញអតិថិជន
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto my-6 px-4">
      <div className="bg-white border border-gray-100 shadow-lg rounded-2xl p-6">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-gray-100">
          <div>
<h2
  className="text-xl font-bold leading-snug tracking-tight text-gray-800"
>
  {customer.name}
</h2>
          </div>
        </div>

        {/* Inline Error Alert */}
        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormRow
            name="name"
            placeholder="ឈ្មោះអតិថិជន"
            value={form.name}
            onChange={handleChange}
            required
          />
          <FormRow
            name="phone"
            placeholder="លេខទូរស័ព្ទ (ឧ. 012 345 678)"
            value={form.phone}
            onChange={handleChange}
          />
          <FormRow
            name="address"
            placeholder="ឈ្មោះ Facebook ឬ តំណ Messenger"
            value={form.address}
            onChange={handleChange}
          />

          <div>
            <select
              id="company"
              name="company"
              aria-label="ក្រុមហ៊ុន"
              value={form.company}
              onChange={handleChange}
              className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-colors"
            >
              <option value="បាយ័ន">បាយ័ន</option>
              <option value="អ៊ិនជា">អ៊ិនជា</option>
              <option value="ស៊ីបុង">ស៊ីបុង</option>
              <option value="ខាងក្រៅ">ខាងក្រៅ</option>
            </select>
          </div>

          <FormRow
            name="customerGroup"
            placeholder="ក្រុមអតិថិជន"
            value={form.customerGroup}
            onChange={handleChange}
          />

          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/customers")}
              className="w-1/3 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              បោះបង់
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-2/3 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? (
                <>
                  <FiLoader className="animate-spin" size={16} />
                  <span>កំពុងរក្សាទុក...</span>
                </>
              ) : (
                <>
                  <FiSave size={16} />
                  <span>រក្សាទុក</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function FormRow({ label, name, placeholder, ...props }) {
  return (
    <div>
      {label && (
        <label
          htmlFor={name}
          className="block text-sm font-medium text-gray-700 mb-1.5"
        >
          {label}
        </label>
      )}
      <input
        id={name}
        name={name}
        type="text"
        placeholder={placeholder}
        aria-label={label || placeholder}
        {...props}
        className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-colors"
      />
    </div>
  );
}