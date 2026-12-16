import api from "./api";

export const createSaleDraft = async (data) => {
  const res = await api.post("/sale-drafts", data);
  return res.data;
};

export const getCustomerSaleDrafts = async (customerId) => {
  const res = await api.get(`/sale-drafts/customer/${customerId}`);
  return res.data;
};

export const getAllPendingSaleDrafts = async () => {
  const res = await api.get("/sale-drafts");
  return res.data;
};

export const getPendingPurchaseItems = async () => {
  const res = await api.get("/sale-drafts/pending-purchase");
  return res.data;
};

export const convertSaleDraft = async (draftId) => {
  const res = await api.post(`/sale-drafts/${draftId}/convert`);
  return res.data;
};

export const deleteSaleDraft = async (draftId) => {
  await api.delete(`/sale-drafts/${draftId}`);
};

export default {
  createSaleDraft,
  getCustomerSaleDrafts,
  getAllPendingSaleDrafts,
  getPendingPurchaseItems,
  convertSaleDraft,
  deleteSaleDraft,
};
