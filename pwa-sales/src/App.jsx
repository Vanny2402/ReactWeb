import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";

import AppLayout from "./layouts/AppLayout";
import ProtectedRoute from "./routes/ProtectedRoute";

const Login = lazy(() => import("./pages/Login"));
const Settings = lazy(() => import("./pages/Settings"));
const CustomerList = lazy(() => import("./pages/customers/CustomerList"));
const CustomerAdd = lazy(() => import("./pages/customers/CustomerAdd"));
const CustomerEdit = lazy(() => import("./pages/customers/CustomerEdit"));
const CustomerDetails = lazy(() => import("./pages/customers/CustomerDetails"));
const CustomerDebtExport = lazy(() => import("./pages/customers/CustomerDebtExport"));
const ProductList = lazy(() => import("./pages/products/ProductList"));
const ProductAdd = lazy(() => import("./pages/products/ProductAdd"));
const ProductEdit = lazy(() => import("./pages/products/ProductEdit"));
const ProductHistory = lazy(() => import("./pages/products/ProductHistory"));
const Sales = lazy(() => import("./pages/Sales"));
const ProductSale = lazy(() => import("./pages/sales/ProductSale"));
const SaleList = lazy(() => import("./pages/sales/SaleList"));
const SaleDetails = lazy(() => import("./pages/sales/SaleDetails"));
const PaymentList = lazy(() => import("./pages/payments/PaymentList"));
const PaymentDetails = lazy(() => import("./pages/payments/PaymentDetails"));
const PaymentAdd = lazy(() => import("./pages/payments/PaymemntAdd"));
const PaymentEdit = lazy(() => import("./pages/payments/PaymemntEdit"));
const PurchaseList = lazy(() => import("./pages/purchases/PurchaseList"));
const PurchaseAdd = lazy(() => import("./pages/purchases/PurchaseAdd"));
const PurchaseEdit = lazy(() => import("./pages/purchases/PurchaseEdit"));
const PendingPurchase = lazy(() => import("./pages/purchases/PendingPurchase"));
const Spending = lazy(() => import("./pages/Spending"));

export default function App() {
  const customerRoutes = [
    { path: "customers", element: <CustomerList /> },
    { path: "customers/add", element: <CustomerAdd /> },
    { path: "customers/:id", element: <CustomerDetails /> },
    { path: "customers/edit/:id", element: <CustomerEdit /> },
    { path: "customers/debt-export", element: <CustomerDebtExport /> },
  ];

  const productRoutes = [
    { path: "products", element: <ProductList /> },
    { path: "products/add", element: <ProductAdd /> },
    { path: "products/edit/:id", element: <ProductEdit /> },
    { path: "products/:id/history", element: <ProductHistory /> },
  ];

  const salesRoutes = [
    { path: "sales", element: <Sales /> },
    { path: "sales/ProductSale", element: <ProductSale /> },
    { path: "sales/list", element: <SaleList /> },
    { path: "sales/SaleDetails/:id", element: <SaleDetails /> },
  ];

  const paymentRoutes = [
    { path: "payments", element: <PaymentList /> },
    { path: "payments/:id", element: <PaymentDetails /> },
    { path: "payments/add", element: <PaymentAdd /> },
    { path: "payments/edit/:id", element: <PaymentEdit /> },
    { path: "payments/add/:id", element: <PaymentAdd /> },
  ];

  const purchaseRoutes = [
    { path: "purchases", element: <PurchaseList /> },
    { path: "purchases/add", element: <PurchaseAdd /> },
    { path: "purchases/edit/:id", element: <PurchaseEdit /> },
    { path: "purchases/pending", element: <PendingPurchase /> },
  ];

  return (
    <BrowserRouter>
      <Suspense fallback={<div className="p-4 text-center">កំពុងដំណើរការ.</div>}>
        <Routes>
          <Route path="/" element={<Login />} />
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              {[...customerRoutes, ...productRoutes, ...salesRoutes, ...paymentRoutes, ...purchaseRoutes].map(
                ({ path, element }) => (
                  <Route key={path} path={path} element={element} />
                )
              )}
              <Route path="spending" element={<Spending />} />
              <Route path="settings" element={<Settings />} />
            </Route>
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
