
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

const getFilenameFromHeader = (contentDisposition) => {
  if (!contentDisposition) return "";

  const encodedMatch = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i);

  if (encodedMatch?.[1]) {
    try {
      return decodeURIComponent(encodedMatch[1].trim());
    } catch {
      return encodedMatch[1].trim();
    }
  }

  const normalMatch = contentDisposition.match(/filename="?([^";]+)"?/i);

  return normalMatch?.[1]?.trim() || "";
};

export const downloadResourceFile = async (file, resourceTitle = "resource") => {
  if (!file?.download_url) {
    throw new Error("آدرس دانلود این فایل در دسترس نیست.");
  }

  // تبدیل آدرس مطلق بک‌اند به مسیر نسبی برای استفاده از Vite Proxy
  const downloadPath = new URL(
    file.download_url,
    window.location.origin
  ).pathname.replace(/^\/api\/v1(?=\/)/, "");

  const response = await api.get(downloadPath, {
    responseType: "blob",
    timeout: 0,
  });

  const contentType =
    response.headers["content-type"] ||
    (file.file_type === "PDF"
      ? "application/pdf"
      : "application/epub+zip");

  const blob = new Blob([response.data], {
    type: contentType,
  });

  const filenameFromHeader = getFilenameFromHeader(
    response.headers["content-disposition"]
  );

  const extension = file.file_type === "PDF" ? ".pdf" : ".epub";

  const fallbackFilename = `${resourceTitle || "resource"}${extension}`;
  const filename = filenameFromHeader || fallbackFilename;

  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = downloadUrl;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  setTimeout(() => {
    window.URL.revokeObjectURL(downloadUrl);
  }, 1000);
};
