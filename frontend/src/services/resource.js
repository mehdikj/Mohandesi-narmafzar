
import api from "./api";

export const getResources = async () => {
  const response = await api.get("/resources/");
  return response.data;
};

export const getResourceById = async (id) => {
  const response = await api.get(`/resources/${id}/`);
  return response.data;
};

export const getCategories = async () => {
  const response = await api.get("/categories/");
  return response.data;
};

export const getAuthors = async () => {
  const response = await api.get("/authors/");
  return response.data;
};

export const createResource = async (resourceData) => {
  const formData = new FormData();

  Object.entries(resourceData).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value.forEach((item) => {
        formData.append(key, item);
      });
    } else if (value !== null && value !== undefined && value !== "") {
      formData.append(key, value);
    }
  });

  const response = await api.post("/resources/", formData);
  return response.data;
};
