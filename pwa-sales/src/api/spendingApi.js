import api from "./api";

export const getSpendingReport = async ({ startDate, endDate }) => {
  const response = await api.get("/spending", {
    params: { startDate, endDate },
  });
  return response.data;
};

export const createSpendingRecord = async (data) => {
  const response = await api.post("/spending", data);
  return response.data;
};

export const deleteSpendingRecord = async (id) => {
  await api.delete(`/spending/manual/${id}`);
};

export default {
  getSpendingReport,
  createSpendingRecord,
  deleteSpendingRecord,
};
