export function applyCustomerDebtChange(queryClient, customerId, debtChange) {
  const id = String(customerId);
  const delta = Number(debtChange);

  const updateCustomer = (customer) =>
    customer
      ? {
          ...customer,
          totalDebt: Number(customer.totalDebt || 0) + delta,
        }
      : customer;

  queryClient.setQueryData(["customer", id], updateCustomer);
  queryClient.setQueryData(["customers"], (customers) =>
    Array.isArray(customers)
      ? customers.map((customer) =>
          String(customer.id) === id ? updateCustomer(customer) : customer
        )
      : customers
  );

  queryClient.invalidateQueries({ queryKey: ["customer", id] });
  queryClient.invalidateQueries({
    queryKey: ["customers"],
    refetchType: "none",
  });
  queryClient.invalidateQueries({
    queryKey: ["customer-payments", id],
    refetchType: "none",
  });
  queryClient.invalidateQueries({
    queryKey: ["customer-sales", id],
    refetchType: "none",
  });
}
