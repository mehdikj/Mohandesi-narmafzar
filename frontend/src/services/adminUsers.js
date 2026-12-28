import api from "./api";

const ADMIN_USERS_ENDPOINT = "/admin/users/";

export const getAdminUsers = async (params = {}) => {
  const response = await api.get(ADMIN_USERS_ENDPOINT, { params });
  return response.data;
};

export const getAdminUser = async (userId) => {
  const response = await api.get(`${ADMIN_USERS_ENDPOINT}${userId}/`);
  return response.data;
};

export const createAdminUser = async (userData) => {
  const response = await api.post(ADMIN_USERS_ENDPOINT, userData);
  return response.data;
};

export const updateAdminUser = async (userId, userData) => {
  const response = await api.patch(
    `${ADMIN_USERS_ENDPOINT}${userId}/`,
    userData
  );
  return response.data;
};

export const updateAdminUserStatus = async (userId, isActive) => {
  const response = await api.patch(
    `${ADMIN_USERS_ENDPOINT}${userId}/status/`,
    { is_active: isActive }
  );
  return response.data;
};
