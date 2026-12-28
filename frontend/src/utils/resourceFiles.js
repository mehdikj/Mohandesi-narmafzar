export const MAX_RESOURCE_FILE_SIZE = 50 * 1024 * 1024;
export const MAX_RESOURCE_FILE_SIZE_MB = 50;
export const RESOURCE_FILE_ACCEPT =
  ".pdf,.epub,application/pdf,application/epub+zip";

export function getResourceFileExtension(file) {
  return file?.name?.split(".").pop()?.toLowerCase() || "";
}

export function getResourceFileType(file) {
  const extension = getResourceFileExtension(file);
  return extension === "pdf" ? "PDF" : extension === "epub" ? "EPUB" : "";
}

export function validateResourceFile(file, { required = true } = {}) {
  if (!file) {
    return required ? "انتخاب فایل PDF یا EPUB الزامی است." : "";
  }

  const extension = getResourceFileExtension(file);

  if (!["pdf", "epub"].includes(extension)) {
    return "فقط فایل‌های PDF و EPUB قابل قبول هستند.";
  }

  if (!Number.isFinite(file.size) || file.size <= 0) {
    return "فایل انتخاب‌شده خالی یا نامعتبر است.";
  }

  if (file.size > MAX_RESOURCE_FILE_SIZE) {
    return `حجم فایل نباید بیشتر از ${MAX_RESOURCE_FILE_SIZE_MB} مگابایت باشد.`;
  }

  return "";
}

export function formatResourceFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "نامشخص";
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
