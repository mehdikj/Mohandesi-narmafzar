
import api from "./api";

// دریافت فهرست کتاب‌ها و منابع
export const getResources = async () => {
  const response = await api.get("/resources/");
  return response.data;
};

// دریافت جزئیات یک کتاب یا منبع
export const getResourceById = async (id) => {
  const response = await api.get(`/resources/${id}/`);
  return response.data;
};

// دریافت دسته‌بندی‌های کتابخانه
export const getCategories = async () => {
  const response = await api.get("/categories/");
  return response.data;
};

// دریافت فهرست نویسندگان
export const getAuthors = async () => {
  const response = await api.get("/authors/");
  return response.data;
};
