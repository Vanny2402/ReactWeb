import api from "./api";

export const createProduct = async (data) => {
  const res = await api.post("/products", data);
  return res.data;
};

export const getProductById = async (id) => {
  const res = await api.get(`/products/${id}`);
  return res.data;
};

export const updateProduct = async (id, data) => {
  const res = await api.put(`/products/${id}`, data);
  return res.data;
};

export const getAllProducts = async () => {
  const res = await api.get("/products");
  return res.data;
};

export const getProductsPage = async ({ page, size, search }) => {
  const res = await api.get("/products/paged", {
    params: { page, size, search },
  });
  return res.data;
};

export const getProductInventorySummary = async () => {
  const res = await api.get("/products/summary");
  return res.data;
};

export const getProductHistorySummary = async (id) => {
  const res = await api.get(`/products/${id}/history/summary`);
  return res.data;
};

export const getProductPurchaseHistory = async (id, { page, size }) => {
  const res = await api.get(`/purchases/products/${id}/history`, {
    params: { page, size },
  });
  return res.data;
};

export const removeProduct = async (id) => {
  await api.delete(`/products/${id}`);
};

export default {
  createProduct,
  getProductById,
  updateProduct,
  getAllProducts,
  getProductsPage,
  getProductInventorySummary,
  getProductHistorySummary,
  getProductPurchaseHistory,
  removeProduct,
};
