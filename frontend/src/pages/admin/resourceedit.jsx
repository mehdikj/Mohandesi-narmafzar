
import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  Save,
  LoaderCircle,
  AlertCircle,
  CheckCircle2,
  X,
  ChevronDown,
  Upload,
  CalendarDays,
} from "lucide-react";

import {
  getResourceById,
  getCategories,
  getAuthors,
  updateResource,
} from "../../services/resource";
import {
  formatResourceFileSize,
  MAX_RESOURCE_FILE_SIZE_MB,
  RESOURCE_FILE_ACCEPT,
  validateResourceFile,
} from "../../utils/resourceFiles";

import "./resourceedit.css";

const initialForm = {
  title: "",
  author_ids: [],
  category_id: "",
  publisher: "",
  publication_year: "",
  language: "fas",
  isbn: "",
  cover_url: "",
  keywords: "",
  description: "",
  status: "DRAFT",
  access_policy: "PUBLIC",
};

function getList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getAuthorIds(resource) {
  const authors = resource.authors ?? resource.author ?? [];
  const list = Array.isArray(authors) ? authors : [authors];

  return list
    .map((author) => {
      if (author && typeof author === "object") {
        return author.id ?? author.pk;
      }

      return author;
    })
    .filter((id) => id !== undefined && id !== null)
    .map(String);
}

function getErrorMessage(error) {
  const data = error.response?.data;

  if (data && typeof data === "object") {
    const details = Object.entries(data)
      .map(([field, messages]) => {
        const message = Array.isArray(messages)
          ? messages.join("، ")
          : typeof messages === "string"
            ? messages
            : JSON.stringify(messages);

        return `${field}: ${message}`;
      })
      .join(" | ");

    if (details) return details;
  }

  return error?.message || "ذخیره تغییرات با مشکل مواجه شد. لطفاً دوباره تلاش کن.";
}

function ResourceEdit() {
  const { id } = useParams();
  const navigate = useNavigate();

  const authorsDropdownRef = useRef(null);

  const [form, setForm] = useState(initialForm);
  const [authors, setAuthors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [currentFiles, setCurrentFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [fileError, setFileError] = useState("");
  const [updatedAt, setUpdatedAt] = useState(null);

  const [authorsOpen, setAuthorsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let isMounted = true;

    const fetchData = async () => {
      setLoading(true);
      setError("");

      try {
        const [
          resourceResponse,
          categoriesResponse,
          authorsResponse,
        ] = await Promise.all([
          getResourceById(id),
          getCategories(),
          getAuthors(),
        ]);

        if (!isMounted) return;

        const resource = resourceResponse?.data ?? resourceResponse;

        setAuthors(getList(authorsResponse));
        setCategories(getList(categoriesResponse));

        setCurrentFiles(
          Array.isArray(resource.files) ? resource.files : []
        );
        setUpdatedAt(resource.updated_at ?? null);

        setForm({
          title: resource.title ?? "",
          author_ids: getAuthorIds(resource),
          category_id:
            resource.category?.id ??
            resource.category?.pk ??
            resource.category_id ??
            "",
          publisher: resource.publisher ?? "",
          publication_year: resource.publication_year ?? "",
          language: resource.language ?? "fas",
          isbn: resource.isbn ?? "",
          cover_url: resource.cover_url ?? "",
          keywords: resource.keywords ?? "",
          description: resource.description ?? "",
          status: resource.status ?? "DRAFT",
          access_policy: resource.access_policy ?? "PUBLIC",
        });
      } catch (err) {
        console.error("Resource edit loading error:", err);

        if (isMounted) {
          setError(
            err?.message || "دریافت اطلاعات منبع برای ویرایش ناموفق بود."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, [id]);

  // بستن فهرست نویسندگان با کلیک بیرون از آن
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (
        authorsDropdownRef.current &&
        !authorsDropdownRef.current.contains(event.target)
      ) {
        setAuthorsOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setAuthorsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleAuthorToggle = (authorId) => {
    const selectedId = String(authorId);

    setForm((previous) => {
      const isSelected = previous.author_ids.includes(selectedId);

      return {
        ...previous,
        author_ids: isSelected
          ? previous.author_ids.filter(
              (item) => item !== selectedId
            )
          : [...previous.author_ids, selectedId],
      };
    });
  };

  const selectedAuthors = authors.filter((author) =>
    form.author_ids.includes(
      String(author.id ?? author.pk)
    )
  );

  const handleVersionFileChange = (event) => {
    const file = event.target.files?.[0] || null;
    const message = validateResourceFile(file);

    setFileError(message);
    setError("");
    setSelectedFile(message ? null : file);
    event.target.value = "";
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.title.trim()) {
      setError("عنوان منبع نمی‌تواند خالی باشد.");
      return;
    }

    if (fileError) {
      setError(fileError);
      return;
    }

    const selectedFileError = validateResourceFile(selectedFile, {
      required: false,
    });
    if (selectedFileError) {
      setFileError(selectedFileError);
      setError(selectedFileError);
      return;
    }

    setSubmitting(true);
    setError("");
    setFileError("");
    setSuccess("");

    try {
      const resourceData = {
        title: form.title.trim(),
        author_ids: form.author_ids.map(Number),
        category_id: form.category_id
          ? Number(form.category_id)
          : null,
        publisher: form.publisher,
        publication_year: form.publication_year || null,
        language: form.language,
        isbn: form.isbn,
        cover_url: form.cover_url,
        keywords: form.keywords,
        description: form.description,
        access_policy: form.access_policy,
        expected_updated_at: updatedAt,
      };

      if (selectedFile) {
        resourceData.file = selectedFile;
      }

      if (!updatedAt) {
        throw new Error("زمان آخرین به‌روزرسانی منبع دریافت نشده است. صفحه را دوباره بارگذاری کن.");
      }

      const updatedResource = await updateResource(id, resourceData);
      if (updatedResource?.updated_at) {
        setUpdatedAt(updatedResource.updated_at);
      }
      setCurrentFiles(
        Array.isArray(updatedResource?.files)
          ? updatedResource.files
          : currentFiles
      );
      setSelectedFile(null);
      setSuccess(
        selectedFile
          ? "اطلاعات منبع و نسخه جدید فایل با موفقیت ثبت شد."
          : "تغییرات منبع با موفقیت ذخیره شد."
      );

      setTimeout(() => {
        navigate(`/resources/${id}`);
      }, 1000);
    } catch (err) {
      console.error("Resource update error:", err);
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="resource-edit-loading" dir="rtl">
        <LoaderCircle className="resource-edit-spin" size={30} />
        <span>در حال دریافت اطلاعات منبع...</span>
      </div>
    );
  }

  if (error && !form.title) {
    return (
      <div className="resource-edit-page" dir="rtl">
        <div className="resource-edit-message error">
          <AlertCircle size={25} />
          <p>{error}</p>
          <Link to={`/resources/${id}`}>
            بازگشت به جزئیات منبع
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="resource-edit-page" dir="rtl">
      <div className="resource-edit-header">
        <Link
          to={`/resources/${id}`}
          className="resource-edit-back"
        >
          <ArrowRight size={18} />
          بازگشت به جزئیات منبع
        </Link>

        <div className="resource-edit-heading">
          <div className="resource-edit-heading-icon">
            <BookOpen size={27} />
          </div>

          <div>
            <h1>ویرایش منبع</h1>
            <p>
              اطلاعات این کتاب یا منبع را ویرایش و ذخیره کن. دسترسی نهایی هنگام ذخیره توسط سرور بررسی می‌شود.
            </p>
          </div>
        </div>
      </div>

      <form
        className="resource-edit-form"
        onSubmit={handleSubmit}
      >
        <section className="resource-edit-section">
          <h2>اطلاعات اصلی منبع</h2>

          <div className="resource-edit-grid">
            <div className="resource-edit-field full-width">
              <label htmlFor="edit-title">عنوان منبع *</label>
              <input
                id="edit-title"
                name="title"
                value={form.title}
                onChange={handleChange}
                required
                disabled={submitting}
              />
            </div>

            {/* انتخاب چندگانه نویسندگان */}
            <div
              className="resource-edit-field full-width"
              ref={authorsDropdownRef}
            >
              <label>نویسندگان</label>

              <div className="resource-edit-dropdown">
                <button
                  type="button"
                  className={`resource-edit-dropdown-trigger ${
                    authorsOpen ? "active" : ""
                  }`}
                  onClick={() => setAuthorsOpen((previous) => !previous)}
                  disabled={submitting}
                  aria-expanded={authorsOpen}
                >
                  <span>
                    {selectedAuthors.length > 0
                      ? selectedAuthors.map((author) => author.name).join("، ")
                      : "انتخاب نویسندگان"}
                  </span>

                  <ChevronDown
                    size={21}
                    className={`resource-edit-dropdown-arrow ${
                      authorsOpen ? "rotated" : ""
                    }`}
                  />
                </button>

                {authorsOpen && (
                  <div className="resource-edit-dropdown-menu">
                    {authors.length > 0 ? (
                      authors.map((author) => {
                        const authorId = String(
                          author.id ?? author.pk
                        );

                        const isSelected =
                          form.author_ids.includes(authorId);

                        return (
                          <label
                            key={authorId}
                            className={`resource-edit-dropdown-option ${
                              isSelected ? "selected" : ""
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() =>
                                handleAuthorToggle(authorId)
                              }
                              disabled={submitting}
                            />

                            <span>{author.name}</span>
                          </label>
                        );
                      })
                    ) : (
                      <p className="resource-edit-dropdown-empty">
                        هنوز نویسنده‌ای ثبت نشده است.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <small>
                تعداد نویسندگان انتخاب‌شده: {form.author_ids.length}
              </small>
            </div>

            <div className="resource-edit-field">
              <label htmlFor="edit-category">دسته‌بندی</label>
              <select
                id="edit-category"
                name="category_id"
                value={form.category_id}
                onChange={handleChange}
                disabled={submitting}
              >
                <option value="">بدون دسته‌بندی</option>
                {categories.map((category) => (
                  <option
                    key={category.id ?? category.pk}
                    value={String(category.id ?? category.pk)}
                  >
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="resource-edit-field">
              <label htmlFor="edit-publisher">ناشر</label>
              <input
                id="edit-publisher"
                name="publisher"
                value={form.publisher}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>

            <div className="resource-edit-field">
              <label htmlFor="edit-year">سال انتشار</label>
              <input
                id="edit-year"
                type="number"
                name="publication_year"
                value={form.publication_year}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>

            <div className="resource-edit-field">
              <label htmlFor="edit-language">زبان</label>
              <select
                id="edit-language"
                name="language"
                value={form.language}
                onChange={handleChange}
                disabled={submitting}
              >
                {!["fas", "eng", "ara"].includes(form.language) && (
                  <option value={form.language}>
                    {form.language}
                  </option>
                )}
                <option value="fas">فارسی</option>
                <option value="eng">انگلیسی</option>
                <option value="ara">عربی</option>
              </select>
            </div>

            <div className="resource-edit-field">
              <label htmlFor="edit-isbn">شابک (ISBN)</label>
              <input
                id="edit-isbn"
                name="isbn"
                value={form.isbn}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>

            <div className="resource-edit-field full-width">
              <label htmlFor="edit-cover">آدرس تصویر جلد</label>
              <input
                id="edit-cover"
                name="cover_url"
                type="url"
                value={form.cover_url}
                onChange={handleChange}
                placeholder="https://example.com/cover.jpg"
                disabled={submitting}
              />
            </div>

            <div className="resource-edit-field full-width">
              <label htmlFor="edit-keywords">کلمات کلیدی</label>
              <input
                id="edit-keywords"
                name="keywords"
                value={form.keywords}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>

            <div className="resource-edit-field full-width">
              <label htmlFor="edit-description">توضیحات</label>
              <textarea
                id="edit-description"
                name="description"
                rows={5}
                value={form.description}
                onChange={handleChange}
                disabled={submitting}
              />
            </div>
          </div>
        </section>

        <section className="resource-edit-section">
          <h2>فایل‌ها و تاریخچه نسخه‌ها</h2>

          {currentFiles.length > 0 ? (
            <div className="resource-edit-files">
              {[...currentFiles]
                .sort((a, b) => Number(b.version || 0) - Number(a.version || 0))
                .map((file) => (
                  <div
                    className={`resource-edit-file ${file.is_active ? "active" : ""}`}
                    key={file.id ?? `${file.version}-${file.file_type}`}
                  >
                    <BookOpen size={22} />
                    <div className="resource-edit-file-details">
                      <strong>
                        {file.file_type || "فایل منبع"} · نسخه {file.version ?? 1}
                      </strong>
                      <span>
                        {file.is_active === false ? "نسخه قدیمی" : "نسخه فعال"}
                        {file.size_bytes
                          ? ` · ${formatResourceFileSize(file.size_bytes)}`
                          : ""}
                      </span>
                      {file.created_at && (
                        <span className="resource-edit-file-date">
                          <CalendarDays size={13} />
                          {new Date(file.created_at).toLocaleDateString("fa-IR")}
                        </span>
                      )}
                    </div>
                    {file.is_active && (
                      <span className="resource-edit-active-badge">فعال</span>
                    )}
                  </div>
                ))}
            </div>
          ) : (
            <p className="resource-edit-no-file">
              اطلاعاتی از فایل منبع در پاسخ سرور وجود ندارد.
            </p>
          )}

          <label className="resource-edit-version-upload">
            <Upload size={23} />
            <strong>
              {selectedFile ? selectedFile.name : "بارگذاری نسخه جدید فایل"}
            </strong>
            <span>
              {selectedFile
                ? `${formatResourceFileSize(selectedFile.size)} · فایل آماده ثبت است`
                : `فایل PDF یا EPUB انتخاب کن. حداکثر حجم ${MAX_RESOURCE_FILE_SIZE_MB} مگابایت است.`}
            </span>
            <input
              type="file"
              accept={RESOURCE_FILE_ACCEPT}
              onChange={handleVersionFileChange}
              disabled={submitting}
            />
          </label>

          {fileError && (
            <div className="resource-form-message error" role="alert">
              <AlertCircle size={18} />
              <span>{fileError}</span>
            </div>
          )}

          {selectedFile && (
            <button
              type="button"
              className="resource-edit-remove-file"
              onClick={() => {
                setSelectedFile(null);
                setFileError("");
              }}
              disabled={submitting}
            >
              <X size={15} />
              انصراف از نسخه جدید
            </button>
          )}

          <div className="resource-edit-file-note">
            با ثبت نسخه جدید، فایل قبلی در تاریخچه نگه‌داری می‌شود و نسخه جدید
            به‌عنوان فایل فعال استفاده خواهد شد.
          </div>
        </section>

        <section className="resource-edit-section">
          <h2>تنظیمات انتشار و دسترسی</h2>

          <div className="resource-edit-grid">
            <div className="resource-edit-field">
              <label>وضعیت انتشار</label>
              <input
                value={
                  form.status === "PUBLISHED"
                    ? "منتشر شده"
                    : form.status === "ARCHIVED"
                      ? "بایگانی شده"
                      : "پیش‌نویس"
                }
                readOnly
                disabled
              />
              <small>تغییر وضعیت از طریق عملیات انتشار یا بایگانی انجام می‌شود.</small>
            </div>

            <div className="resource-edit-field">
              <label htmlFor="edit-access">سطح دسترسی</label>
              <select
                id="edit-access"
                name="access_policy"
                value={form.access_policy}
                onChange={handleChange}
                disabled={submitting}
              >
                <option value="PUBLIC">عمومی</option>
                <option value="REGISTERED_ONLY">
                  فقط کاربران عضو
                </option>
                <option value="SUBSCRIPTION_LIMITED">
                  محدود به اشتراک
                </option>
                <option value="GROUP_SPECIFIC">گروه خاص</option>
              </select>
            </div>
          </div>
        </section>

        {error && (
          <div className="resource-edit-message error">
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

        {success && (
          <div className="resource-edit-message success">
            <CheckCircle2 size={19} />
            <span>{success}</span>
          </div>
        )}

        <div className="resource-edit-footer">
          <Link
            to={`/resources/${id}`}
            className="resource-edit-cancel"
          >
            انصراف
          </Link>

          <button
            type="submit"
            className="resource-edit-submit"
            disabled={submitting}
          >
            {submitting ? (
              <LoaderCircle
                className="resource-edit-spin"
                size={19}
              />
            ) : (
              <Save size={19} />
            )}

            {submitting ? "در حال ذخیره..." : "ذخیره تغییرات"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ResourceEdit;
