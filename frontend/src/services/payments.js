import api from "./api";

const MY_PAYMENTS_ENDPOINT = "/my-payments/";

export const createPayment = async (planId) => {
  const response = await api.post("/payments/", { plan_id: Number(planId) });
  return response.data;
};

const normalizeApiEndpoint = (endpoint) => {
  if (!endpoint || typeof endpoint !== "string") {
    throw new Error("آدرس تکمیل پرداخت از سرور دریافت نشد.");
  }

  let path;
  try {
    path = new URL(endpoint, window.location.origin).pathname;
  } catch {
    path = endpoint;
  }

  path = path.replace(/^\/api\/v1(?=\/)/, "");
  if (!path.startsWith("/")) path = `/${path}`;
  return path;
};

export const completeMockPayment = async (endpoint, token, outcome) => {
  const path = normalizeApiEndpoint(endpoint);
  const response = await api.post(path, { token, outcome });
  return response.data;
};

export const getMyPayments = async (params = {}) => {
  const response = await api.get(MY_PAYMENTS_ENDPOINT, { params });
  return response.data;
};

export const getPaymentByAuthority = async (authority) => {
  const response = await api.get(`/payments/${encodeURIComponent(authority)}/`);
  return response.data;
};
