import api from "./api";

const BASE_URL = "/purchases";

export const getPurchasesByMonthYear = async ({ month, year }) => {
  const res = await api.get(`${BASE_URL}/filter`, {
    params: { month, year },
  });

  return Array.isArray(res.data)
    ? res.data
    : res.data?.content || [];
};

export const getPurchaseById = async (id) => {
  const res = await api.get(`${BASE_URL}/${id}`);
  return res.data;
};

export const createPurchase = async (data) => {
  const res = await api.post(BASE_URL, data);
  return res.data;
};

export const updatePurchase = async (id, data) => {
  const res = await api.put(`${BASE_URL}/${id}`, data);
  return res.data;
};

export const deletePurchase = async (id) => {
  await api.delete(`${BASE_URL}/${id}`);
};

const purchaseApi = {
  getPurchasesByMonthYear,
  getPurchaseById,
  createPurchase,
  updatePurchase,
  deletePurchase,
};

export default purchaseApi;
