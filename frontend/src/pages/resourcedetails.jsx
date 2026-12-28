
import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  UserRound,
  Layers,
  CalendarDays,
  Building2,
  Hash,
  Languages,
  FileText,
  AlertCircle,
  RefreshCw,
  Pencil,
  Download,
  File,
  CheckCircle2,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import {
  getResourceById,
  downloadResourceFile,
} from "../services/resource";

import "./resourcedetails.css";

function getName(value) {
  if (!value) return "ثبت نشده";

  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  return (
    value.name ||
    value.title ||
    value.full_name ||
    value.display_name ||
    "ثبت نشده"
  );
}

function getAuthors(resource) {
  const authors = resource.author || resource.authors;

  if (Array.isArray(authors)) {
    return authors.map(getName).join("، ") || "ثبت نشده";
  }

  return authors ? getName(authors) : "ثبت نشده";
}

function getDescription(resource) {
  return (
    resource.description ||
    resource.summary ||
    resource.abstract ||
    "توضیحی برای این منبع ثبت نشده است."
  );
}

function getCover(resource) {
  const cover =
    resource.cover_url ||
    resource.cover_image ||
    resource.cover ||
    resource.thumbnail ||
    resource.image;

  if (typeof cover === "string") return cover;

  if (cover && typeof cover === "object") {
    return cover.url || cover.image || "";
  }

  return "";
}

function formatFileSize(bytes) {
  if (!bytes || bytes <= 0) return "نامشخص";

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function AnimatedBookCover({ src, alt }) {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="resource-details-cover">
      <div className="resource-book">
        <div className="resource-book-pages" aria-hidden="true">
          <div className="resource-book-page-lines" />
        </div>

        <div className="resource-book-cover">
          {src && !imageError ? (
            <img
              src={src}
              alt={alt}
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="resource-details-cover-placeholder">
              <BookOpen size={65} />
              <span>Digital Library</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function ResourceDetails() {
  const { id } = useParams();
  const { isAuthenticated, user } = useAuth();

  const [resource, setResource] = useState(null);
  const role = String(user?.role || "").toUpperCase();
  const canEdit =
    isAuthenticated &&
    (role === "ADMIN" || role === "LIBRARIAN" || user?.is_superuser === true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [downloadingFileId, setDownloadingFileId] = useState(null);
  const [downloadError, setDownloadError] = useState("");

  const fetchResource = useCallback(async () => {
    setLoading(true);
    setError("");
    setResource(null);

    try {
      const response = await getResourceById(id);
      setResource(response.data ?? response);
    } catch (err) {
      console.error("Resource details error:", err);

      setError(
        "دریافت اطلاعات این منبع با مشکل مواجه شد. ممکن است منبع وجود نداشته باشد یا دسترسی به آن مجاز نباشد."
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    const timeout = window.setTimeout(() => fetchResource(), 0);
    return () => window.clearTimeout(timeout);
  }, [fetchResource]);

  const handleDownload = async (file) => {
    if (downloadingFileId !== null) return;

    setDownloadingFileId(file.id);
    setDownloadError("");

    try {
      await downloadResourceFile(file, resource.title);
    } catch (err) {
      console.error("Resource download error:", err);

      setDownloadError(
        err.response?.status === 404
          ? "فایل موردنظر پیدا نشد یا دیگر فعال نیست."
          : err.response?.status === 401
            ? "برای دانلود این فایل باید وارد حساب کاربری شوید."
            : err.response?.status === 403
              ? "شما اجازه دانلود این فایل را ندارید."
              : "دانلود فایل با مشکل مواجه شد. لطفاً دوباره تلاش کنید."
      );
    } finally {
      setDownloadingFileId(null);
    }
  };

  if (loading) {
    return (
      <div className="resource-details-page" dir="rtl">
        <div className="resource-details-state">
          <div className="resource-details-loader" />
          <p>در حال دریافت اطلاعات منبع...</p>
        </div>
      </div>
    );
  }

  if (error || !resource) {
    return (
      <div className="resource-details-page" dir="rtl">
        <Link to="/resources" className="resource-back-link">
          <ArrowRight size={18} />
          بازگشت به منابع کتابخانه
        </Link>

        <div className="resource-details-state resource-details-error">
          <AlertCircle size={42} />
          <h2>دریافت اطلاعات ناموفق بود</h2>
          <p>{error || "اطلاعات این منبع پیدا نشد."}</p>

          <button type="button" onClick={fetchResource}>
            <RefreshCw size={17} />
            تلاش مجدد
          </button>
        </div>
      </div>
    );
  }

  const title =
    resource.title ||
    resource.name ||
    resource.display_name ||
    "بدون عنوان";

  const category = getName(resource.category);
  const author = getAuthors(resource);
  const description = getDescription(resource);
  const cover = getCover(resource);

  const files = Array.isArray(resource.files)
    ? resource.files.filter((file) => file.is_active)
    : [];

  const details = [
    {
      label: "ناشر",
      value: resource.publisher,
      icon: Building2,
    },
    {
      label: "سال انتشار",
      value: resource.publication_year || resource.year,
      icon: CalendarDays,
    },
    {
      label: "شابک (ISBN)",
      value: resource.isbn,
      icon: Hash,
    },
    {
      label: "زبان",
      value: resource.language,
      icon: Languages,
    },
    {
      label: "نوع منبع",
      value: resource.resource_type || resource.type,
      icon: FileText,
    },
    {
      label: "تعداد صفحات",
      value: resource.page_count || resource.pages,
      icon: BookOpen,
    },
  ].filter(
    (item) =>
      item.value !== undefined &&
      item.value !== null &&
      item.value !== ""
  );

  return (
    <div className="resource-details-page" dir="rtl">
      <div className="resource-details-toolbar">
        <Link to="/resources" className="resource-back-link">
          <ArrowRight size={18} />
          بازگشت به منابع کتابخانه
        </Link>

        {canEdit && (
          <Link
            to={`/admin/resources/${id}/edit`}
            className="resource-edit-button"
          >
            <Pencil size={17} />
            ویرایش منبع
          </Link>
        )}
      </div>

      <section className="resource-details-card">
        <div className="resource-details-main">
          <AnimatedBookCover src={cover} alt={title} />

          <div className="resource-details-info">
            <span className="resource-details-eyebrow">
              جزئیات منبع کتابخانه
            </span>

            <h1>{title}</h1>

            <div className="resource-details-tags">
              <span>
                <Layers size={15} />
                {category}
              </span>

              <span>
                <UserRound size={15} />
                {author}
              </span>
            </div>

            <div className="resource-details-description">
              <h2>درباره این منبع</h2>
              <p>{description}</p>
            </div>
          </div>
        </div>

        {details.length > 0 && (
          <div className="resource-extra-details">
            <h2>مشخصات منبع</h2>

            <div className="resource-extra-grid">
              {details.map((item) => {
                const Icon = item.icon;

                return (
                  <div className="resource-extra-item" key={item.label}>
                    <div className="resource-extra-icon">
                      <Icon size={19} />
                    </div>

                    <div>
                      <span>{item.label}</span>
                      <strong>{getName(item.value)}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="resource-download-section">
          <div className="resource-download-heading">
            <div>
              <h2>فایل‌های قابل دانلود</h2>
              <p>نسخه دیجیتال این منبع را دریافت کنید.</p>
            </div>

            <div className="resource-download-heading-icon">
              <Download size={21} />
            </div>
          </div>

          {downloadError && (
            <div className="resource-download-error" role="alert">
              <AlertCircle size={18} />
              <span>{downloadError}</span>
            </div>
          )}

          {files.length > 0 ? (
            <div className="resource-download-list">
              {files.map((file) => {
                const isPdf = file.file_type === "PDF";
                const isDownloading = downloadingFileId === file.id;

                return (
                  <div className="resource-download-item" key={file.id}>
                    <div
                      className={`resource-download-file-icon ${
                        isPdf ? "pdf" : "epub"
                      }`}
                    >
                      <FileText size={25} />
                    </div>

                    <div className="resource-download-file-info">
                      <strong>
                        {isPdf ? "فایل PDF" : "فایل EPUB"}
                      </strong>

                      <span>
                        نسخه {file.version} ·{" "}
                        {formatFileSize(file.size_bytes)}
                      </span>
                    </div>

                    <button
                      type="button"
                      className="resource-download-button"
                      onClick={() => handleDownload(file)}
                      disabled={downloadingFileId !== null}
                    >
                      {isDownloading ? (
                        <>
                          <RefreshCw
                            size={17}
                            className="resource-download-spin"
                          />
                          در حال دانلود
                        </>
                      ) : (
                        <>
                          <Download size={17} />
                          دانلود
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="resource-download-empty">
              <File size={27} />
              <span>
                در حال حاضر فایل فعالی برای دانلود این منبع وجود ندارد.
              </span>
            </div>
          )}

          {files.length > 0 && (
            <div className="resource-download-note">
              <CheckCircle2 size={16} />
              <span>
                فایل‌ها از سرور کتابخانه دریافت می‌شوند.
              </span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

export default ResourceDetails;
