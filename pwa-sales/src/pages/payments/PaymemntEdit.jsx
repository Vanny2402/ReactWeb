import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import NumericKeypadInput from "../../components/NumericKeypadInput";
import paymentApi from "../../api/paymentApi";
import {
  FiLoader,
  FiUser,
  FiDollarSign,
  FiCalendar,
  FiFileText,
  FiSave,
} from "react-icons/fi";
import { formdateForm } from "../../utils/formatAmount";
import { applyCustomerDebtChange } from "../../utils/customerCache";

const PaymentEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [payment, setPayment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    amount: "",
    remark: "",
    paymentDate: "",
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const loadPayment = async () => {
      try {
        const res = await paymentApi.getPaymentById(id);
        const data = res.data;
        setPayment(data);

        setForm({
          amount: data.amount || "",
          remark: data.remark || "",
          paymentDate: data.paymentDate ? formdateForm(data.paymentDate) : "",
        });
      } catch (err) {
        console.error(err);
        alert("❌ មិនអាចទាញយកការបង់ប្រាក់បានទេ!");
      } finally {
        setLoading(false);
      }
    };
    loadPayment();
  }, [id]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const localDate = new Date(form.paymentDate);
      const utcDate = new Date(
        localDate.getTime() - localDate.getTimezoneOffset() * 60000
      );
      const updatedAmount = Number(form.amount);
      await paymentApi.updatePayment(id, {
        id: payment.id,
        amount: updatedAmount,
        remark: form.remark,
        paymentDate: utcDate.toISOString(),
        customerId: payment.customer?.id,
      });
      applyCustomerDebtChange(
        queryClient,
        payment.customer?.id,
        Number(payment.amount) - updatedAmount
      );
      queryClient.invalidateQueries({
        queryKey: ["payment-report-page"],
        refetchType: "none",
      });

      navigate("/payments");
    } catch (err) {
      console.error("Update failed:", err.response?.data || err.message);
      alert("❌ មិនអាចកែប្រែការបង់ប្រាក់បានទេ!");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 flex flex-col justify-center items-center bg-white/85 backdrop-blur-[1px] z-50 gap-2">
        <FiLoader className="animate-spin text-blue-600" size={28} />
        <span className="text-sm font-medium text-gray-700">
          កំពុងដំណើរការ...
        </span>
      </div>
    );
  }

  if (!payment) {
    return (
      <div className="max-w-md mx-auto mt-8 p-4 rounded-xl bg-gray-50 border border-gray-200 text-center text-sm text-gray-600">
        No payment found
      </div>
    );
  }

  return (
    <div className="max-w-lg mx-auto my-6 px-4">
      <div className="bg-white border border-gray-100 shadow-lg rounded-2xl p-6">
        {/* Header */}
        <div className="pb-4 mb-5 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-800">
            កែប្រែការបង់ប្រាក់
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Customer (read-only) */}
          <div>
            <NumericKeypadInput
              type="text"
              lang="km"
              value={payment.customer?.name || ""}
              readOnly
              className="w-full rounded-xl border border-gray-200 bg-gray-100 px-3.5 py-2.5 text-sm text-gray-600 cursor-not-allowed"
            />
          </div>

          {/* Amount */}
          <div>
            <input
              id="amount"
              type="number"
              lang="en"
              inputMode="decimal"
              name="amount"
              value={form.amount}
              onChange={handleChange}
              step="0.01"
              className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-colors"
              required
            />
          </div>

          {/* Remark */}
          <div>
            <input
              id="remark"
              type="text"
              lang="km"
              inputMode="text"
              name="remark"
              value={form.remark}
              onChange={handleChange}
              className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 placeholder:text-gray-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-colors"
              placeholder="បញ្ចូលចំណាំ..."
            />
          </div>

          {/* Payment Date */}
          <div>
            <input
              id="paymentDate"
              type="datetime-local"
              lang="en"
              name="paymentDate"
              value={form.paymentDate}
              onChange={handleChange}
              className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm text-gray-800 shadow-2xs focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition-colors"
              required
            />
          </div>

          {/* Buttons */}
          <div className="pt-2 flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/payments")}
              className="w-2/3 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
            >
              ថយក្រោយ
            </button>
            <button
              type="submit"
              disabled={saving}
              className="w-2/5 inline-flex items-center justify-center rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {saving ? (
                <>
                  <FiLoader className="animate-spin shrink-0" size={10} />
                  <span>កំពុងរក្សាទុក...</span>
                </>
              ) : (
                <>
                  <FiSave size={14} className="shrink-0" />
                  <span>រក្សាទុក</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PaymentEdit;