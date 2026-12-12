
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

export const createCategory = async (name, parentId = "") => {
  const data = { name };

  if (parentId) {
    data.parent = parentId;
  }

  const response = await api.post("/categories/", data);
  return response.data;
};

export const getAuthors = async () => {
  const response = await api.get("/authors/");
  return response.data;
};

export const createAuthor = async (name) => {
  const response = await api.post("/authors/", { name });
  return response.data;
};

export const createResource = async (resourceData) => {
  const formData = new FormData();

  Object.entries(resourceData).forEach(([key, value]) => {
    if (key === "author_ids") {
      const authorIds = Array.isArray(value) ? value : [value];

      authorIds.forEach((id) => {
        if (id !== null && id !== undefined && id !== "") {
          formData.append("author_ids", String(id));
        }
      });

      return;
    }

    if (key === "file") {
      if (value instanceof File) {
        formData.append("file", value);
      }
      return;
    }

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

export const updateResource = async (id, resourceData) => {
  const response = await api.patch(`/resources/${id}/`, resourceData);
  return response.data;
};
