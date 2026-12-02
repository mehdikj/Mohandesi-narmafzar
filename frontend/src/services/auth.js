
import api from "./api";

// ثبت‌نام کاربر جدید
export const registerUser = async (userData) => {
  const response = await api.post("/auth/register/", userData);
  return response.data;
};

// ورود کاربر
export const loginUser = async (credentials) => {
  const response = await api.post("/auth/login/", credentials);

  const { access, refresh, user } = response.data;

  localStorage.setItem("access_token", access);
  localStorage.setItem("refresh_token", refresh);
  localStorage.setItem("user", JSON.stringify(user));

  return user;
};

// دریافت اطلاعات کاربر واردشده
export const getCurrentUser = async () => {
  const response = await api.get("/users/me/");

  localStorage.setItem("user", JSON.stringify(response.data));

  return response.data;
};

// خروج کاربر
export const logoutUser = () => {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("user");
};
