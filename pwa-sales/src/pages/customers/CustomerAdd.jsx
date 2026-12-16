import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { createCustomer } from "../../api/customerApi.js";


export default function CustomerAdd() {
  const nav = useNavigate();
  const queryClient = useQueryClient();

  const [form, setForm] = useState({
    name: "",
    phone: "",
    address: "",
    company: "",
    customerGroup: "",
  });

  const [loading, setLoading] = useState(false);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSave(e) {
    e.preventDefault();
    setLoading(true);

    try {
      await createCustomer(form);
      await queryClient.invalidateQueries({
        queryKey: ["customers"],
        refetchType: "none",
      });
      nav("/customers");
    } catch (err) {
      console.error(err);
      alert("មិនអាចបញ្ចូលអតិថិជនបានទេ!");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-4">
      <h1 className="text-xl font-bold mb-4">បង្កើតអតិថិជន</h1>

      <form className="space-y-3" onSubmit={handleSave}>
        <input
          type="text"
          name="name"
          placeholder="ឈ្មោះអតិថិជន"
          className="w-full border px-4 py-3 rounded-xl"
          value={form.name}
          onChange={handleChange}
          required
        />
        <input
          type="text"
          name="phone"
          placeholder="078,...."
          className="w-full border px-4 py-3 rounded-xl"
          value={form.phone}
          onChange={handleChange}
        />
        <input
          type="text"
          name="address"
          placeholder="ឈ្មោះ Facebook ឬ តំណ Messenger"
          className="w-full border px-4 py-3 rounded-xl"
          value={form.address}
          onChange={handleChange}
        />
        <select
          name="company"
          value={form.company || "បាយ័ន"}
          onChange={handleChange}
          className="w-full rounded-xl border bg-white px-4 py-3 text-slate-800"
        >
          <option value="បាយ័ន">បាយ័ន</option>
          <option value="អ៊ិនជា">អ៊ិនជា</option>
          <option value="ស៊ីបុង">ស៊ីបុង</option>
          <option value="ខាងក្រៅ">ខាងក្រៅ</option>
        </select>
        <input
          type="text"
          name="customerGroup"
          placeholder="ឈ្មោះក្រុម"
          className="w-full border px-4 py-3 rounded-xl"
          value={form.customerGroup}
          onChange={handleChange}
        />

        <button
          type="submit"
          className="w-full bg-blue-600 text-white py-3 rounded-xl disabled:opacity-50"
          disabled={loading}
        >
          {loading ? "កំពុងរក្សាទុក..." : "រក្សាទុក"}
        </button>
      </form>
    </div>
  );
}