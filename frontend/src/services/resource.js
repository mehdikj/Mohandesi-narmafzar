
import api from "./api";
import { validateResourceFile } from "../utils/resourceFiles";

export const getResources = async (params = {}) => {
  const response = await api.get("/resources/", { params });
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

const appendFormValue = (formData, key, value) => {
  if (value === null || value === undefined || value === "") return;

  if (key === "file") {
    if (typeof File !== "undefined" && value instanceof File) {
      formData.append(key, value);
    }
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item) => {
      if (item !== null && item !== undefined && item !== "") {
        formData.append(key, String(item));
      }
    });
    return;
  }

  formData.append(key, String(value));
};

const toResourceFormData = (resourceData) => {
  const formData = new FormData();

  Object.entries(resourceData).forEach(([key, value]) => {
    if (
      key === "status" ||
      key === "files" ||
      key === "updated_at"
    ) {
      return;
    }

    appendFormValue(formData, key, value);
  });

  return formData;
};

export const createResource = async (resourceData) => {
  const fileError = validateResourceFile(resourceData?.file);
  if (fileError) throw new Error(fileError);

  const payload = { ...resourceData };

  delete payload.status;
  delete payload.expected_updated_at;
  delete payload.updated_at;

  const response = await api.post(
    "/resources/",
    toResourceFormData(payload),
    { timeout: 0 }
  );

  return response.data;
};

export const updateResource = async (id, resourceData) => {
  const payload = { ...resourceData };

  if (payload.file) {
    const fileError = validateResourceFile(payload.file);
    if (fileError) throw new Error(fileError);
  }

  if (!payload.expected_updated_at) {
    throw new Error(
      "برای ذخیره تغییرات، زمان آخرین به‌روزرسانی منبع لازم است."
    );
  }

  delete payload.status;
  delete payload.files;
  delete payload.updated_at;

  const hasNewFile =
    typeof File !== "undefined" && payload.file instanceof File;

  const response = hasNewFile
    ? await api.patch(
        `/resources/${id}/`,
        toResourceFormData(payload),
        { timeout: 0 }
      )
    : await api.patch(`/resources/${id}/`, payload);

  return response.data;
};

export const publishResource = async (id, expectedUpdatedAt) => {
  if (!expectedUpdatedAt) {
    throw new Error(
      "زمان آخرین به‌روزرسانی منبع در دسترس نیست."
    );
  }

  const response = await api.post(
    `/resources/${id}/publish/`,
    {
      expected_updated_at: expectedUpdatedAt,
    }
  );

  return response.data;
};

export const archiveResource = async (id, expectedUpdatedAt) => {
  if (!expectedUpdatedAt) {
    throw new Error(
      "زمان آخرین به‌روزرسانی منبع در دسترس نیست."
    );
  }

  const response = await api.post(
    `/resources/${id}/archive/`,
    {
      expected_updated_at: expectedUpdatedAt,
    }
  );

  return response.data;
};

export const restoreResource = async (id, expectedUpdatedAt) => {
  if (!expectedUpdatedAt) {
    throw new Error("زمان آخرین به‌روزرسانی منبع در دسترس نیست.");
  }

  const response = await api.post(`/resources/${id}/restore/`, {
    expected_updated_at: expectedUpdatedAt,
  });
  return response.data;
};

export const deleteResource = async (id) => {
  const response = await api.delete(`/resources/${id}/`);
  return response.data;
};

export const bulkCreateResources = async (items = []) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error(
      "حداقل یک منبع برای ثبت گروهی لازم است."
    );
  }

  const formData = new FormData();

  items.forEach((item, index) => {
    const fileError = validateResourceFile(item?.file);
    if (fileError) {
      throw new Error(`منبع شماره ${index + 1}: ${fileError}`);
    }
  });

  const serializedItems = items.map((item, index) => {
    const payload = { ...item };
    const uploadedFile = payload.file;

    delete payload.file;
    delete payload.status;
    delete payload.updated_at;
    delete payload.expected_updated_at;

    if (typeof File !== "undefined" && uploadedFile instanceof File) {
      const fileKey = `resource_file_${index}`;
      payload.file_key = fileKey;
      formData.append(fileKey, uploadedFile);
    }

    return payload;
  });

  formData.append("items", JSON.stringify(serializedItems));

  const response = await api.post(
    "/resources/bulk/",
    formData,
    { timeout: 0 }
  );

  return response.data;
};

const getFilenameFromHeader = (contentDisposition) => {
  if (!contentDisposition) return "";

  const encodedMatch = contentDisposition.match(
    /filename\*=UTF-8''([^;]+)/i
  );

  if (encodedMatch?.[1]) {
    try {
      return decodeURIComponent(encodedMatch[1].trim());
    } catch {
      return encodedMatch[1].trim();
    }
  }

  const normalMatch = contentDisposition.match(
    /filename="?([^";]+)"?/i
  );

  return normalMatch?.[1]?.trim() || "";
};

export const downloadResourceFile = async (
  file,
  resourceTitle = "resource"
) => {
  if (!file?.download_url) {
    throw new Error(
      "آدرس دانلود این فایل در دسترس نیست."
    );
  }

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

  const extension =
    file.file_type === "PDF" ? ".pdf" : ".epub";

  const fallbackFilename =
    `${resourceTitle || "resource"}${extension}`;

  const filename = filenameFromHeader || fallbackFilename;

  const downloadUrl = window.URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = downloadUrl;
  link.download = filename;

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    window.URL.revokeObjectURL(downloadUrl);
  }, 1000);
};
