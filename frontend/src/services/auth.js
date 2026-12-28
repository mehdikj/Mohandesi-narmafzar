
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

// خروج امن: نشست محلی فوراً پاک می‌شود و توکن Refresh نیز در سرور باطل می‌شود.
export const logoutUser = () => {
  const accessToken = localStorage.getItem("access_token");
  const refreshToken = localStorage.getItem("refresh_token");

  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
  localStorage.removeItem("user");

  if (accessToken && refreshToken) {
    api.post(
      "/auth/logout/",
      { refresh: refreshToken },
      { headers: { Authorization: `Bearer ${accessToken}` } }
    ).catch(() => {
      // Local logout remains complete even when the server cannot be reached.
    });
  }
};

// تغییر رمز عبور حساب کاربری
export const changePassword = async (passwordData) => {
  const response = await api.post("/auth/password/change/", passwordData);
  return response.data;
};
