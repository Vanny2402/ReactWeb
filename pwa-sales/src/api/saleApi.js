import api from "./api";

export const createSale = (data) => api.post("/sales", data);
export const getSaleById = (id) => api.get(`/sales/${id}`);
export const updateSale = (id, data) => api.put(`/sales/${id}`, data);
export const removeSale = (id) => api.delete(`/sales/${id}`);
export const getProductSalesHistory = (productId, { page, size }) =>
  api.get(`/sales/products/${productId}/history`, {
    params: { page, size },
  });

export const getSalesByDate = ({ startDate, endDate, page, size }) =>
  api.get("/sales/by-date", {
    params: { startDate, endDate, page, size },
  });

export const getSalesListByDate = ({
  startDate,
  endDate,
  page,
  size,
  convertedFromDraft,
}) =>
  api.get("/sales/by-date/list", {
    params: { startDate, endDate, page, size, convertedFromDraft },
  });

export const getSalesByDateSummary = ({ startDate, endDate }) =>
  api.get("/sales/by-date/summary", {
    params: { startDate, endDate },
  });


const saleApi = {
  createSale,
  getSaleById,
  updateSale,
  removeSale,
  getProductSalesHistory,
  getSalesByDate,
  getSalesListByDate,
  getSalesByDateSummary,
};

export default saleApi;
