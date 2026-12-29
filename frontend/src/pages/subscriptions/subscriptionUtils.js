export const normalizeList = (value) => {
  if (Array.isArray(value)) return value;
  if (Array.isArray(value?.results)) return value.results;
  if (Array.isArray(value?.data)) return value.data;
  return [];
};

export const getErrorMessage = (error, fallback = "عملیات انجام نشد. دوباره تلاش کنید.") => {
  const data = error?.response?.data;
  if (typeof data === "string") return data;
  if (data?.detail) return String(data.detail);
  if (data && typeof data === "object") {
    const messages = Object.entries(data).flatMap(([key, value]) => {
      const entries = Array.isArray(value) ? value : [value];
      return entries.map((item) => {
        if (item && typeof item === "object") return `${key}: ${JSON.stringify(item)}`;
        return key === "non_field_errors" ? String(item) : `${key}: ${String(item)}`;
      });
    });
    if (messages.length) return messages.join("، ");
  }
  return error?.message || fallback;
};

export const formatDate = (value, withTime = false) => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR", {
    dateStyle: "medium",
    ...(withTime ? { timeStyle: "short" } : {}),
  }).format(date);
};

export const formatAmount = (value) => {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return new Intl.NumberFormat("fa-IR").format(amount);
};

export const formatDuration = (days) => {
  const value = Number(days);
  if (!Number.isFinite(value) || value <= 0) return "مدت نامشخص";
  if (value === 1) return "۱ روز";
  if (value % 365 === 0) return `${new Intl.NumberFormat("fa-IR").format(value / 365)} سال`;
  if (value % 30 === 0) return `${new Intl.NumberFormat("fa-IR").format(value / 30)} ماه`;
  if (value % 7 === 0) return `${new Intl.NumberFormat("fa-IR").format(value / 7)} هفته`;
  return `${new Intl.NumberFormat("fa-IR").format(value)} روز`;
};

export const getSubscriptionStatus = (subscription) => {
  const status = String(subscription?.status || "").toUpperCase();
  if (status === "CANCELLED") return { label: "لغوشده", tone: "cancelled" };
  if (status === "EXPIRED") return { label: "پایان‌یافته", tone: "expired" };
  if (status === "ACTIVE" && subscription?.is_valid) return { label: "فعال", tone: "active" };

  const start = subscription?.start_date ? new Date(subscription.start_date).getTime() : 0;
  if (status === "ACTIVE" && start > Date.now()) return { label: "در انتظار شروع", tone: "pending" };
  if (status === "ACTIVE") return { label: "نیازمند بررسی", tone: "pending" };
  return { label: status || "نامشخص", tone: "pending" };
};

export const getPaymentStatus = (payment) => {
  const status = String(payment?.status || "").toUpperCase();
  if (status === "SUCCESS") return { label: "موفق", tone: "active" };
  if (status === "FAILED") return { label: "ناموفق", tone: "failed" };
  if (status === "PENDING") return { label: "در انتظار تکمیل", tone: "pending" };
  return { label: status || "نامشخص", tone: "pending" };
};

export const toLocalDateTimeInput = (value = new Date()) => {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};


export const fetchAllPages = async (fetchPage, params = {}) => {
  const items = [];
  let page = 1;
  while (page <= 25) {
    const response = await fetchPage({ ...params, page, page_size: 100 });
    const currentItems = normalizeList(response);
    items.push(...currentItems);
    if (Array.isArray(response) || !response?.next || currentItems.length === 0) break;
    page += 1;
  }
  return items;
};
