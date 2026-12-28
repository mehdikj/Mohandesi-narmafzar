
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Search,
  RefreshCw,
  Edit3,
  Send,
  Archive,
  Trash2,
  FileText,
  BookOpen,
  Users,
  CalendarDays,
  HardDrive,
  AlertCircle,
  X,
  History,
  Download,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import {
  getResources,
  publishResource,
  archiveResource,
  deleteResource,
  downloadResourceFile,
} from "../../services/resource";

import "./resourcemanagement.css";

const STATUS_LABELS = {
  DRAFT: "پیش‌نویس",
  PUBLISHED: "منتشرشده",
  ARCHIVED: "بایگانی‌شده",
};

const POLICY_LABELS = {
  PUBLIC: "عمومی",
  REGISTERED_ONLY: "فقط کاربران عضو",
  SUBSCRIPTION_LIMITED: "محدود به اشتراک",
  GROUP_SPECIFIC: "گروه‌های مشخص",
  CONFIDENTIAL: "محرمانه",
};

const getErrorMessage = (error) => {
  const data = error?.response?.data;

  if (typeof data === "string") return data;
  if (data?.detail) return data.detail;

  if (data && typeof data === "object") {
    const details = Object.entries(data)
      .map(([key, value]) => {
        const message = Array.isArray(value)
          ? value.join("، ")
          : String(value);

        return `${key}: ${message}`;
      })
      .filter(Boolean)
      .join(" | ");

    if (details) return details;
  }

  return error?.message || "خطایی رخ داده است.";
};

const formatBytes = (bytes) => {
  if (!bytes) return "نامشخص";

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
};

const formatDate = (date) => {
  if (!date) return "نامشخص";

  return new Date(date).toLocaleDateString("fa-IR");
};

function ResourceManagement() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [activeStatus, setActiveStatus] = useState("ALL");
  const [busyId, setBusyId] = useState(null);
  const [downloadingFileKey, setDownloadingFileKey] = useState(null);
  const [error, setError] = useState("");
  const [expandedVersions, setExpandedVersions] = useState([]);

  const normalizedRole = String(user?.role || "").toUpperCase();
  const isLibraryStaff =
    normalizedRole === "ADMIN" ||
    normalizedRole === "LIBRARIAN" ||
    user?.is_superuser === true;
  const canDelete =
    normalizedRole === "ADMIN" || user?.is_superuser === true;

  const loadResources = useCallback(async (showRefresh = false) => {
    try {
      setError("");

      if (showRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      const response = await getResources(
        isLibraryStaff ? {} : { managed: "true" }
      );

      const items = Array.isArray(response)
        ? response
        : Array.isArray(response?.results)
          ? response.results
          : [];

      setResources(items);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isLibraryStaff]);

  useEffect(() => {
    const timeout = window.setTimeout(() => loadResources(), 0);
    return () => window.clearTimeout(timeout);
  }, [loadResources]);

  const counts = useMemo(() => ({
    ALL: resources.length,
    DRAFT: resources.filter((item) => item.status === "DRAFT").length,
    PUBLISHED: resources.filter((item) => item.status === "PUBLISHED").length,
    ARCHIVED: resources.filter((item) => item.status === "ARCHIVED").length,
  }), [resources]);

  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase();

    return resources.filter((resource) => {
      const matchesStatus =
        activeStatus === "ALL" ||
        resource.status === activeStatus;

      const authorNames = (resource.authors || [])
        .map((author) => author.name)
        .join(" ");

      const searchableText = [
        resource.title,
        resource.publisher,
        resource.isbn,
        resource.category?.name,
        authorNames,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return matchesStatus && searchableText.includes(query);
    });
  }, [resources, search, activeStatus]);

  const toggleVersions = (resourceId) => {
    setExpandedVersions((current) =>
      current.includes(resourceId)
        ? current.filter((id) => id !== resourceId)
        : [...current, resourceId]
    );
  };

  const handleVersionDownload = async (resource, file) => {
    if (!file?.download_url || downloadingFileKey !== null) return;

    const fileKey = `${resource.id}-${file.id ?? file.version}`;
    setDownloadingFileKey(fileKey);
    setError("");

    try {
      await downloadResourceFile(file, resource.title);
    } catch (downloadError) {
      const status = downloadError.response?.status;
      const message =
        status === 401
          ? "برای دانلود این نسخه باید دوباره وارد حساب کاربری شوی."
          : status === 403
            ? "اجازه دانلود این نسخه را نداری."
            : status === 404
              ? "فایل این نسخه روی سرور پیدا نشد."
              : getErrorMessage(downloadError);
      setError(message);
    } finally {
      setDownloadingFileKey(null);
    }
  };

  const handlePublish = async (resource) => {
    if (!window.confirm(`آیا از انتشار منبع «${resource.title}» مطمئن هستید؟`)) {
      return;
    }

    try {
      setBusyId(resource.id);
      setError("");

      await publishResource(resource.id, resource.updated_at);
      await loadResources(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleArchive = async (resource) => {
    if (!window.confirm(`آیا می‌خواهید منبع «${resource.title}» بایگانی شود؟`)) {
      return;
    }

    try {
      setBusyId(resource.id);
      setError("");

      await archiveResource(resource.id, resource.updated_at);
      await loadResources(true);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };


  const handleDelete = async (resource) => {
    if (!canDelete) {
      setError("شما مجوز حذف منابع را ندارید.");
      return;
    }

    const confirmed = window.confirm(
      `هشدار: منبع «${resource.title}» برای همیشه حذف می‌شود. ادامه می‌دهید؟`
    );

    if (!confirmed) return;

    try {
      setBusyId(resource.id);
      setError("");

      await deleteResource(resource.id);

      setResources((current) =>
        current.filter((item) => item.id !== resource.id)
      );
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const statusTabs = [
    { key: "ALL", label: "همه منابع" },
    { key: "DRAFT", label: "پیش‌نویس‌ها" },
    { key: "PUBLISHED", label: "منتشرشده‌ها" },
    { key: "ARCHIVED", label: "بایگانی‌شده‌ها" },
  ];

  return (
    <main className="resource-management-page" dir="rtl">
      <header className="resource-management-header">
        <div>
          <span className="resource-management-eyebrow">
            {isLibraryStaff ? "پنل مدیریت کتابخانه" : "دسترسی‌های اختصاصی"}
          </span>

          <h1>{isLibraryStaff ? "مدیریت منابع" : "منابع تحت مدیریت من"}</h1>

          <p>
            {isLibraryStaff
              ? "مشاهده، ویرایش و مدیریت وضعیت منابع کتابخانه"
              : "منابعی که مدیر کتابخانه برای مدیریت آن‌ها به شما مجوز داده است"}
          </p>
        </div>

        <button
          type="button"
          className="resource-management-refresh"
          onClick={() => loadResources(true)}
          disabled={refreshing || loading}
        >
          <RefreshCw
            size={17}
            className={refreshing ? "is-spinning" : ""}
          />
          <span>به‌روزرسانی</span>
        </button>
      </header>

      <section className="resource-management-stats">
        <div className="resource-management-stat">
          <span className="resource-stat-icon purple">
            <BookOpen size={20} />
          </span>
          <div>
            <strong>{counts.ALL}</strong>
            <span>کل منابع</span>
          </div>
        </div>

        <div className="resource-management-stat">
          <span className="resource-stat-icon orange">
            <FileText size={20} />
          </span>
          <div>
            <strong>{counts.DRAFT}</strong>
            <span>پیش‌نویس</span>
          </div>
        </div>

        <div className="resource-management-stat">
          <span className="resource-stat-icon green">
            <Send size={20} />
          </span>
          <div>
            <strong>{counts.PUBLISHED}</strong>
            <span>منتشرشده</span>
          </div>
        </div>

        <div className="resource-management-stat">
          <span className="resource-stat-icon gray">
            <Archive size={20} />
          </span>
          <div>
            <strong>{counts.ARCHIVED}</strong>
            <span>بایگانی‌شده</span>
          </div>
        </div>
      </section>

      <section className="resource-management-panel">
        <div className="resource-management-toolbar">
          <div className="resource-management-tabs">
            {statusTabs.map((tab) => (
              <button
                type="button"
                key={tab.key}
                className={activeStatus === tab.key ? "active" : ""}
                onClick={() => setActiveStatus(tab.key)}
              >
                {tab.label}
                <span>{counts[tab.key]}</span>
              </button>
            ))}
          </div>

          <label className="resource-management-search">
            <Search size={18} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="جست‌وجوی عنوان، نویسنده یا ناشر..."
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="پاک کردن جست‌وجو"
              >
                <X size={16} />
              </button>
            )}
          </label>
        </div>

        {error && (
          <div className="resource-management-error">
            <AlertCircle size={19} />
            <span>{error}</span>
            <button
              type="button"
              onClick={() => setError("")}
              aria-label="بستن پیام"
            >
              <X size={17} />
            </button>
          </div>
        )}

        {loading ? (
          <div className="resource-management-message">
            <RefreshCw size={24} className="is-spinning" />
            <span>در حال دریافت منابع...</span>
          </div>
        ) : filteredResources.length === 0 ? (
          <div className="resource-management-message">
            <BookOpen size={32} />
            <strong>منبعی پیدا نشد</strong>
            <span>
              {search
                ? "عبارت جست‌وجو را تغییر دهید."
                : "در این بخش هنوز منبعی وجود ندارد."}
            </span>
          </div>
        ) : (
          <div className="resource-management-list">
            {filteredResources.map((resource) => {
              const isBusy = busyId === resource.id;
              // ResourceSerializer does not expose can_manage; let the backend
              // authorize the actual update instead of hiding the edit action.
              const canAttemptManage =
                isLibraryStaff && (normalizedRole === "ADMIN" || resource.can_manage !== false);

              const files = [...(resource.files || [])].sort(
                (a, b) => b.version - a.version
              );

              const activeFile = files.find((file) => file.is_active);
              const isExpanded = expandedVersions.includes(resource.id);

              return (
                <article
                  className="resource-management-card"
                  key={resource.id}
                >
                  <div className="resource-management-card-main">
                    <div className="resource-management-cover">
                      {resource.cover_url ? (
                        <img src={resource.cover_url} alt={resource.title} />
                      ) : (
                        <BookOpen size={28} />
                      )}
                    </div>

                    <div className="resource-management-info">
                      <div className="resource-management-title-row">
                        <h3>{resource.title}</h3>

                        <span
                          className={`resource-status status-${String(
                            resource.status || ""
                          ).toLowerCase()}`}
                        >
                          {STATUS_LABELS[resource.status] || resource.status}
                        </span>
                      </div>

                      <div className="resource-management-meta">
                        <span>
                          <Users size={14} />
                          {(resource.authors || [])
                            .map((author) => author.name)
                            .join("، ") || "بدون نویسنده"}
                        </span>

                        <span>
                          <BookOpen size={14} />
                          {resource.category?.name || "بدون دسته‌بندی"}
                        </span>

                        <span>
                          <CalendarDays size={14} />
                          {formatDate(resource.created_at)}
                        </span>
                      </div>

                      <div className="resource-management-file-info">
                        <span>
                          <FileText size={14} />
                          {activeFile ? activeFile.file_type : "بدون فایل"}
                        </span>

                        {activeFile && (
                          <>
                            <span>نسخه فعال: {activeFile.version}</span>
                            <span>
                              <HardDrive size={14} />
                              {formatBytes(activeFile.size_bytes)}
                            </span>
                          </>
                        )}

                        <span>
                          {POLICY_LABELS[resource.access_policy] ||
                            resource.access_policy}
                        </span>
                      </div>

                      {files.length > 0 && (
                        <div className="resource-version-section">
                          <button
                            type="button"
                            className="resource-version-toggle"
                            onClick={() => toggleVersions(resource.id)}
                            aria-expanded={isExpanded}
                            aria-label={`نمایش تاریخچه نسخه‌های ${resource.title}`}
                          >
                            <History size={17} />

                            <span>
                              تاریخچه نسخه‌ها ({files.length})
                            </span>

                            {isExpanded ? (
                              <ChevronUp size={17} />
                            ) : (
                              <ChevronDown size={17} />
                            )}
                          </button>

                          {isExpanded && (
                            <div className="resource-version-list">
                              {files.map((file) => (
                                <div
                                  className={`resource-version-item ${
                                    file.is_active ? "active" : ""
                                  }`}
                                  key={file.id}
                                >
                                  <div className="resource-version-details">
                                    <strong>
                                      نسخه {file.version ?? 1}
                                    </strong>

                                    <span>
                                      {file.file_type} ·{" "}
                                      {formatBytes(file.size_bytes)}
                                    </span>

                                    <span>
                                      <CalendarDays size={13} />
                                      {formatDate(file.created_at)}
                                    </span>
                                  </div>

                                  <div className="resource-version-status">
                                    {file.is_active ? (
                                      <span className="version-active">
                                        <CheckCircle2 size={14} />
                                        نسخه فعال
                                      </span>
                                    ) : (
                                      <span className="version-inactive">
                                        <Clock size={14} />
                                        نسخه قدیمی
                                      </span>
                                    )}

                                    {file.download_url && (
                                      <button
                                        type="button"
                                        className="resource-version-download"
                                        onClick={() => handleVersionDownload(resource, file)}
                                        disabled={downloadingFileKey !== null}
                                        title={`دانلود نسخه ${file.version ?? 1}`}
                                      >
                                        {downloadingFileKey === `${resource.id}-${file.id ?? file.version}` ? (
                                          <RefreshCw size={14} className="is-spinning" />
                                        ) : (
                                          <Download size={14} />
                                        )}
                                        دانلود نسخه
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="resource-management-actions">
                    {canAttemptManage && (
                      <>
                        <button
                          type="button"
                          className="resource-action edit"
                          onClick={() =>
                            navigate(`/admin/resources/${resource.id}/edit`)
                          }
                          disabled={isBusy}
                          title="ویرایش منبع"
                        >
                          <Edit3 size={16} />
                          <span>ویرایش</span>
                        </button>

                        {resource.status === "DRAFT" && (
                          <button
                            type="button"
                            className="resource-action publish"
                            onClick={() => handlePublish(resource)}
                            disabled={isBusy}
                            title="انتشار منبع"
                          >
                            <Send size={16} />
                            <span>انتشار</span>
                          </button>
                        )}

                        {resource.status === "PUBLISHED" && (
                          <button
                            type="button"
                            className="resource-action archive"
                            onClick={() => handleArchive(resource)}
                            disabled={isBusy}
                            title="بایگانی منبع"
                          >
                            <Archive size={16} />
                            <span>بایگانی</span>
                          </button>
                        )}

                      </>
                    )}

                    {canDelete && (
                      <button
                        type="button"
                        className="resource-action delete"
                        onClick={() => handleDelete(resource)}
                        disabled={isBusy}
                        title="حذف منبع"
                      >
                        <Trash2 size={16} />
                        <span>حذف</span>
                      </button>
                    )}

                    {isBusy && (
                      <span className="resource-action-loading">
                        در حال انجام...
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {!loading && filteredResources.length > 0 && (
          <footer className="resource-management-footer">
            نمایش {filteredResources.length} منبع از {resources.length} منبع
          </footer>
        )}
      </section>
    </main>
  );
}

export default ResourceManagement;
