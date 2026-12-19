
import api from "./api";

// دریافت فهرست علاقه‌مندی‌های کاربر
export const getFavorites = async () => {
  const response = await api.get("/favorites/");
  return response.data;
};

// افزودن کتاب به علاقه‌مندی‌ها
export const addFavorite = async (resourceId) => {
  const response = await api.post("/favorites/", {
    resource: resourceId,
  });

  return response.data;
};

// حذف کتاب از علاقه‌مندی‌ها
export const removeFavorite = async (resourceId) => {
  const response = await api.delete(`/favorites/${resourceId}/`);
  return response.data;
};
