import React, { useRef, useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import NumericKeypadInput from "../../components/NumericKeypadInput";
import customerApi from "../../api/customerApi";
import paymentApi from "../../api/paymentApi";
import { applyCustomerDebtChange } from "../../utils/customerCache";
import "./PaymentList.css";
import { useLocation } from "react-router-dom";
import { formatDateForInput } from "../../utils/formatAmount";

const FormGroup = ({ label, children }) => (
  <div className="form-group">
    <label>{label}</label>
    {children}
  </div>
);

const PaymentAdd = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { id } = useParams();

  const { state } = useLocation();
  const customerFromState = state?.customer;
  const [customers, setCustomers] = useState(
    () => customerFromState ? [customerFromState] : []
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [formData, setFormData] = useState({
    customerId: id || "",
    amount: state?.amount ?? customerFromState?.totalDebt ?? "",
    paymentDate: formatDateForInput(new Date()),
    remark: "",
  });
  const initialCustomerId = useRef(formData.customerId);

  const fetchCustomerDebt = async (customerId) => {
    if (!customerId) return 0;
    try {
      const data = await customerApi.getCustomerById(customerId); // Make sure API returns totalDebt
      const debt = data.totalDebt || 0;
      setTotalDebt(debt); // store in state
      return debt;
    } catch (err) {
      console.error("Failed to fetch customer debt", err);
      setTotalDebt(0);
      return 0;
    }
  };

  const [totalDebt, setTotalDebt] = useState(0);
  // Load only the selected customer for customer-specific payments.
  useEffect(() => {
    let active = true;

    async function loadCustomers() {
      try {
        if (initialCustomerId.current) {
          const selectedCustomer =
            customerFromState?.id === Number(initialCustomerId.current)
              ? customerFromState
              : await customerApi.getCustomerById(initialCustomerId.current);

          if (!active) return;
          setCustomers([selectedCustomer]);
          const debt = Number(selectedCustomer.totalDebt || 0);
          setTotalDebt(debt);
          setFormData((prev) => ({ ...prev, amount: String(debt) }));
          return;
        }

        const data = await customerApi.getAllCustomers();
        if (active) setCustomers(Array.isArray(data) ? data : []);
      } catch (loadError) {
        console.error("Failed to load payment customer", loadError);
        if (active) setError("មិនអាចទាញយកអតិថិជនបានទេ!");
      }
    }

    loadCustomers();
    return () => {
      active = false;
    };
  }, [customerFromState]);

  // Handle input changes
  const handleChange = ({ target: { name, value } }) => {
    let val = value;

    // Validate amount
    if (name === "amount") {
      if (Number(val) > totalDebt) {
        setError(`❌ ទឹកប្រាក់បង់មិនអាចលើស ${totalDebt} បានទេ!`);
        val = totalDebt;
      } else {
        setError("");
      }
    }

    setFormData((prev) => ({ ...prev, [name]: val }));
    // Auto-fill amount when changing customer
    if (name === "customerId") {
      fetchCustomerDebt(val).then((debt) =>
        setFormData((prev) => ({ ...prev, amount: debt }))
      );
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (Number(formData.amount) > totalDebt) {
      setError(`មិនអាចបង់ប្រាក់លើស ${totalDebt} បានទេ!`);
      return;
    }
    setLoading(true);

    try {
      const payload = {
        customer: { id: parseInt(formData.customerId, 10) },
        amount: Number(formData.amount),
        paymentDate: formData.paymentDate,
        remark: formData.remark,
      };

      await paymentApi.createPayment(payload);
      applyCustomerDebtChange(
        queryClient,
        payload.customer.id,
        -payload.amount
      );
      queryClient.invalidateQueries({
        queryKey: ["payment-report-page"],
        refetchType: "none",
      });
      queryClient.invalidateQueries({
        queryKey: ["customer-sales", payload.customer.id],
        refetchType: "none",
      });
      queryClient.invalidateQueries({
        queryKey: ["customer-payments", payload.customer.id],
        refetchType: "none",
      });
      // alert("ការបង់ប្រាក់បានបន្ថែមដោយជោគជ័យ!");
      const customerDetailsPath = `/customers/${payload.customer.id}`;
      navigate(
        state?.returnTo === customerDetailsPath
          ? customerDetailsPath
          : "/payments",
        { replace: true }
      );
    } catch (err) {
      console.error(err);
      setError("❌ កំហុស! មិនអាចរក្សាទុកការបង់ប្រាក់បានទេ។");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="payment-add">
      <form onSubmit={handleSubmit} className="form-card">
        {error && <p className="error-text">{error}</p>}
        <FormGroup
        >
          <select className="w-full border rounded-xl pl-4 pr-3 py-2"
            name="customerId"
            placeholder="ជ្រើសរើសអតិថិជន"
            value={formData.customerId}
            onChange={handleChange}
            required
            disabled={!!id}
          >
            <option value="">ជ្រើសរើសអតិថិជន</option>
            {customers.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </FormGroup>

        <FormGroup
        >
          <NumericKeypadInput className="w-full border rounded-xl pl-4 pr-3 py-2"
            type="number"
            placeholder="ចំនួនទឹកប្រាក់"
            lang="en"
            inputMode="decimal"
            name="amount"
            value={formData.amount}
            onChange={handleChange}
            required
            min="0.01"
            step="0.01"
          />
        </FormGroup>

        <div className="form-row">
          <FormGroup >
            <input className="w-full border rounded-xl pl-4 pr-3 py-2"
              type="datetime-local"
              lang="en"
              name="paymentDate"
              value={formData.paymentDate}
              onChange={handleChange}
            />
          </FormGroup>
          <FormGroup >
            <input className="w-full border rounded-xl pl-4 pr-3 py-2"
              type="text"
              placeholder="កំណត់ចំណាំ"
              lang="km"
              inputMode="text"
              name="remark"
              value={formData.remark}
              onChange={handleChange}
            />
          </FormGroup>
        </div>

        <button type="submit" className="btn btn-submit" disabled={loading}>
          {loading ? "កំពុងរក្សាទុក..." : "រក្សាទុក"}
        </button>
      </form>
    </div>
  );
};
export default PaymentAdd;
