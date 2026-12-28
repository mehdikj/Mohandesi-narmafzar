import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowRight,
  AlertCircle,
  Check,
  CheckCircle,
  FileText,
  LoaderCircle,
  Plus,
  Trash2,
  Upload,
  X,
  XCircle,
  BookPlus,
  ChevronDown,
  Pencil,
} from "lucide-react";

import {
  bulkCreateResources,
  getAuthors,
  getCategories,
} from "../../services/resource";
import {
  formatResourceFileSize,
  MAX_RESOURCE_FILE_SIZE_MB,
  RESOURCE_FILE_ACCEPT,
  validateResourceFile,
} from "../../utils/resourceFiles";

import "./resourcecreate.css";
import "./resourcebulk.css";

const createResourceDraft = (file, index) => ({
  id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2)}`,
  file,
  title: file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim(),
  author_ids: [],
  publisher: "",
  publication_year: "",
  language: "fas",
  category_id: "",
  isbn: "",
  cover_url: "",
  keywords: "",
  description: "",
  access_policy: "PUBLIC",
  status: "pending",
  resourceId: null,
  error: "",
});

const validateFile = (file) => validateResourceFile(file);


const errorToText = (value) => {
  if (!value) return "ثبت این منبع ناموفق بود.";
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(errorToText).join("، ");
  if (typeof value === "object") {
    return Object.entries(value)
      .map(([key, item]) => `${key}: ${errorToText(item)}`)
      .join(" | ");
  }
  return String(value);
};

function ResourceBulk() {
  const navigate = useNavigate();

  const [authors, setAuthors] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [pageError, setPageError] = useState("");
  const [rows, setRows] = useState([]);
  const [activeRowId, setActiveRowId] = useState(null);

  const activeRow = rows.find((row) => row.id === activeRowId) || null;

  useEffect(() => {
    const loadFormData = async () => {
      try {
        const [authorsData, categoriesData] = await Promise.all([
          getAuthors(),
          getCategories(),
        ]);

        setAuthors(
          Array.isArray(authorsData)
            ? authorsData
            : authorsData?.results || []
        );
        setCategories(
          Array.isArray(categoriesData)
            ? categoriesData
            : categoriesData?.results || []
        );
      } catch {
        setPageError("دریافت اطلاعات نویسندگان و دسته‌بندی‌ها ناموفق بود.");
      } finally {
        setLoadingData(false);
      }
    };

    loadFormData();
  }, []);

  const successCount = useMemo(
    () => rows.filter((row) => row.status === "success").length,
    [rows]
  );

  const failedCount = useMemo(
    () => rows.filter((row) => row.status === "error").length,
    [rows]
  );

  const invalidFileCount = useMemo(
    () => rows.filter((row) => row.status !== "success" && validateFile(row.file)).length,
    [rows]
  );

  const addFiles = (event) => {
    const files = Array.from(event.target.files || []);
    if (!files.length) return;

    setRows((previous) => [
      ...previous,
      ...files.map((file, index) => createResourceDraft(file, index)),
    ]);
    setPageError("");
    event.target.value = "";
  };

  const updateRow = (rowId, changes) => {
    setRows((previous) =>
      previous.map((row) =>
        row.id === rowId ? { ...row, ...changes } : row
      )
    );
  };

  const toggleAuthor = (rowId, authorId) => {
    const id = String(authorId);

    setRows((previous) =>
      previous.map((row) => {
        if (row.id !== rowId) return row;

        const selected = row.author_ids.includes(id);

        return {
          ...row,
          author_ids: selected
            ? row.author_ids.filter((item) => item !== id)
            : [...row.author_ids, id],
        };
      })
    );
  };

  const removeRow = (rowId) => {
    setRows((previous) => previous.filter((row) => row.id !== rowId));
    setActiveRowId((previous) => (previous === rowId ? null : previous));
  };

  const replaceFile = (rowId, file) => {
    if (!file) return;

    updateRow(rowId, {
      file,
      status: "pending",
      resourceId: null,
      error: "",
      title: file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim(),
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setPageError("");

    if (!rows.length) {
      setPageError("ابتدا حداقل یک فایل انتخاب کن.");
      return;
    }

    const pendingRows = rows.filter((row) => row.status !== "success");

    if (!pendingRows.length) {
      setPageError("تمام منابع با موفقیت ثبت شده‌اند.");
      return;
    }

    for (const row of pendingRows) {
      const fileError = validateFile(row.file);

      if (fileError) {
        setActiveRowId(row.id);
        setPageError(`«${row.file?.name || row.title}»: ${fileError}`);
        return;
      }

      if (!row.title.trim()) {
        setActiveRowId(row.id);
        setPageError(`برای فایل «${row.file.name}» عنوان وارد کن.`);
        return;
      }

      if (!row.category_id) {
        setActiveRowId(row.id);
        setPageError(`برای منبع «${row.title}» دسته‌بندی انتخاب کن.`);
        return;
      }
    }

    setSubmitting(true);

    try {
      const items = pendingRows.map((row) => ({
        title: row.title.trim(),
        author_ids: row.author_ids.map(Number),
        publisher: row.publisher.trim(),
        publication_year: row.publication_year
          ? Number(row.publication_year)
          : null,
        language: row.language,
        category_id: Number(row.category_id),
        isbn: row.isbn.trim(),
        cover_url: row.cover_url.trim(),
        keywords: row.keywords.trim(),
        description: row.description.trim(),
        access_policy: row.access_policy,
        file: row.file,
      }));

      const response = await bulkCreateResources(items);
      const results = Array.isArray(response?.results) ? response.results : [];

      setRows((previous) =>
        previous.map((row) => {
          if (row.status === "success") return row;

          const index = pendingRows.findIndex((item) => item.id === row.id);
          if (index < 0) return row;

          const result =
            results.find((item) => Number(item.index) === index) || results[index];

          if (!result) {
            return {
              ...row,
              status: "error",
              error: "پاسخ سرور برای این منبع دریافت نشد.",
            };
          }

          if (result.success) {
            return {
              ...row,
              status: "success",
              resourceId: result.resource_id,
              error: "",
            };
          }

          return {
            ...row,
            status: "error",
            error: errorToText(result.error),
          };
        })
      );
    } catch (error) {
      const message = errorToText(error.response?.data || error.message);
      setPageError(message);
      setRows((previous) =>
        previous.map((row) =>
          pendingRows.some((pendingRow) => pendingRow.id === row.id)
            ? { ...row, status: "error", error: message }
            : row
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingData) {
    return (
      <div className="resource-create-loading">
        <LoaderCircle className="spin" size={28} />
        <span>در حال دریافت اطلاعات...</span>
      </div>
    );
  }

  const renderResourceEditor = (row, index) => {
    const selectedAuthors = authors.filter((author) =>
      row.author_ids.includes(String(author.id))
    );
    const fileError = validateFile(row.file);
    const isLocked = submitting || row.status === "success";

    return (
      <>
        <div className="resource-bulk-modal-heading">
          <div>
            <span className="resource-bulk-modal-eyebrow">
              ویرایش اطلاعات منبع {index + 1}
            </span>
            <h2>{row.title || row.file.name}</h2>
            <p>{row.file.name}</p>
          </div>
          <button
            type="button"
            className="resource-bulk-modal-close"
            onClick={() => setActiveRowId(null)}
            aria-label="بستن پنجره"
          >
            <X size={21} />
          </button>
        </div>

        <div className="resource-bulk-modal-body">
          <section className="resource-form-section">
            <h2>اطلاعات اصلی منبع</h2>

            <div className="resource-form-grid">
              <div className="resource-form-field full-width">
                <label>عنوان منبع *</label>
                <input
                  value={row.title}
                  onChange={(event) =>
                    updateRow(row.id, { title: event.target.value })
                  }
                  placeholder="عنوان کتاب یا منبع"
                  disabled={isLocked}
                  required
                />
              </div>

              <div className="resource-form-field">
                <label>نویسندگان</label>

                <details className="resource-bulk-author-picker">
                  <summary>
                    <span>
                      {selectedAuthors.length
                        ? selectedAuthors.map((author) => author.name).join("، ")
                        : "انتخاب نویسندگان"}
                    </span>
                    <ChevronDown size={18} />
                  </summary>

                  <div className="resource-bulk-author-options">
                    {authors.length === 0 ? (
                      <p>هنوز نویسنده‌ای ثبت نشده است.</p>
                    ) : (
                      authors.map((author) => {
                        const isSelected = row.author_ids.includes(
                          String(author.id)
                        );

                        return (
                          <label
                            key={author.id}
                            className={isSelected ? "selected" : ""}
                          >
                            <span>{author.name}</span>
                            <span
                              className={`resource-bulk-check ${
                                isSelected ? "checked" : ""
                              }`}
                            >
                              {isSelected && <Check size={14} color="#fff" />}
                            </span>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              disabled={isLocked}
                              onChange={() => toggleAuthor(row.id, author.id)}
                            />
                          </label>
                        );
                      })
                    )}
                  </div>
                </details>

                <small>
                  برای انتخاب چند نویسنده، کافی است روی نام آن‌ها کلیک کنی.
                </small>
              </div>

              <div className="resource-form-field">
                <label>دسته‌بندی *</label>
                <select
                  value={row.category_id}
                  onChange={(event) =>
                    updateRow(row.id, { category_id: event.target.value })
                  }
                  disabled={isLocked}
                  required
                >
                  <option value="">انتخاب دسته‌بندی</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="resource-form-field">
                <label>ناشر</label>
                <input
                  value={row.publisher}
                  onChange={(event) =>
                    updateRow(row.id, { publisher: event.target.value })
                  }
                  placeholder="نام ناشر"
                  disabled={isLocked}
                />
              </div>

              <div className="resource-form-field">
                <label>سال انتشار</label>
                <input
                  type="number"
                  value={row.publication_year}
                  onChange={(event) =>
                    updateRow(row.id, { publication_year: event.target.value })
                  }
                  placeholder="مثلاً 1402"
                  disabled={isLocked}
                />
              </div>

              <div className="resource-form-field">
                <label>زبان</label>
                <select
                  value={row.language}
                  onChange={(event) =>
                    updateRow(row.id, { language: event.target.value })
                  }
                  disabled={isLocked}
                >
                  <option value="fas">فارسی</option>
                  <option value="eng">انگلیسی</option>
                  <option value="ara">عربی</option>
                </select>
              </div>

              <div className="resource-form-field">
                <label>شابک (ISBN)</label>
                <input
                  value={row.isbn}
                  onChange={(event) =>
                    updateRow(row.id, { isbn: event.target.value })
                  }
                  placeholder="شابک کتاب"
                  disabled={isLocked}
                />
              </div>

              <div className="resource-form-field">
                <label>آدرس تصویر جلد</label>
                <input
                  value={row.cover_url}
                  onChange={(event) =>
                    updateRow(row.id, { cover_url: event.target.value })
                  }
                  placeholder="https://example.com/cover.jpg"
                  disabled={isLocked}
                />
              </div>

              <div className="resource-form-field full-width">
                <label>کلمات کلیدی</label>
                <input
                  value={row.keywords}
                  onChange={(event) =>
                    updateRow(row.id, { keywords: event.target.value })
                  }
                  placeholder="مثلاً برنامه‌نویسی، کامپیوتر، هوش مصنوعی"
                  disabled={isLocked}
                />
              </div>

              <div className="resource-form-field full-width">
                <label>توضیحات</label>
                <textarea
                  value={row.description}
                  onChange={(event) =>
                    updateRow(row.id, { description: event.target.value })
                  }
                  rows={5}
                  placeholder="توضیحات مربوط به منبع..."
                  disabled={isLocked}
                />
              </div>
            </div>
          </section>

          <section className="resource-form-section">
            <h2>فایل منبع</h2>
            <label className="resource-file-upload resource-bulk-file-upload">
              <Upload size={28} />
              <strong>{row.file.name}</strong>
              <span>
                {fileError ||
                  `${formatResourceFileSize(row.file.size)} · حداکثر ${MAX_RESOURCE_FILE_SIZE_MB} مگابایت · برای جایگزینی کلیک کن.`}
              </span>
              <input
                type="file"
                accept={RESOURCE_FILE_ACCEPT}
                disabled={isLocked}
                onChange={(event) => {
                  replaceFile(row.id, event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
            {fileError && (
              <div className="resource-form-message error">
                <AlertCircle size={18} />
                <span>{fileError}</span>
              </div>
            )}
          </section>

          <section className="resource-form-section">
            <h2>تنظیمات انتشار و دسترسی</h2>

            <div className="resource-form-grid">
              <div className="resource-form-field full-width resource-bulk-draft-info">
                <label>وضعیت انتشار</label>
                <span>
                  منبع پس از ثبت به‌صورت پیش‌نویس ذخیره می‌شود. انتشار یا
                  بایگانی آن بعداً از طریق عملیات مدیریت منبع انجام خواهد شد.
                </span>
              </div>

              <div className="resource-form-field">
                <label>سطح دسترسی</label>
                <select
                  value={row.access_policy}
                  onChange={(event) =>
                    updateRow(row.id, { access_policy: event.target.value })
                  }
                  disabled={isLocked}
                >
                  <option value="PUBLIC">عمومی</option>
                  <option value="REGISTERED_ONLY">فقط کاربران عضو</option>
                  <option value="SUBSCRIPTION_LIMITED">محدود به اشتراک</option>
                  <option value="GROUP_SPECIFIC">گروه خاص</option>
                  <option value="CONFIDENTIAL">محرمانه</option>
                </select>
              </div>
            </div>
          </section>

          {row.status === "error" && (
            <div className="resource-form-message error">
              <AlertCircle size={18} />
              <span>{row.error}</span>
            </div>
          )}

          {row.status === "success" && (
            <div className="resource-form-message success">
              <CheckCircle size={18} />
              <span>این منبع با موفقیت ثبت شده است.</span>
            </div>
          )}
        </div>

        <div className="resource-bulk-modal-footer">
          <button
            type="button"
            className="resource-cancel-button"
            onClick={() => setActiveRowId(null)}
          >
            بستن
          </button>
          <button
            type="button"
            className="resource-submit-button"
            onClick={() => setActiveRowId(null)}
          >
            <Check size={18} />
            ذخیره تغییرات
          </button>
        </div>
      </>
    );
  };

  return (
    <div className="resource-create-page resource-bulk-page" dir="rtl">
      <div className="resource-create-header">
        <button
          type="button"
          className="resource-back-button"
          onClick={() => navigate("/resources")}
        >
          <ArrowRight size={18} />
          بازگشت به کتابخانه
        </button>

        <div className="resource-create-title">
          <div className="resource-create-icon">
            <BookPlus size={27} />
          </div>
          <div>
            <h1>ثبت گروهی منابع</h1>
            <p>
              فایل‌ها را انتخاب کن و اطلاعات هر منبع را جداگانه تکمیل کن.
            </p>
          </div>
        </div>
      </div>

      <form className="resource-create-form" onSubmit={handleSubmit}>
        <section className="resource-form-section resource-bulk-picker">
          <h2>انتخاب فایل‌های منابع</h2>

          <label className="resource-file-upload">
            <Upload size={30} />
            <strong>انتخاب چند فایل PDF یا EPUB</strong>
            <span>
              هر فایل به‌عنوان یک منبع جداگانه با فرم اطلاعات مستقل ثبت می‌شود.
              حداکثر حجم هر فایل {MAX_RESOURCE_FILE_SIZE_MB} مگابایت است.
            </span>
            <input
              type="file"
              accept={RESOURCE_FILE_ACCEPT}
              multiple
              onChange={addFiles}
            />
          </label>

          <div className="resource-bulk-stats">
            <span>تعداد منابع: {rows.length}</span>
            <span className="success-text">موفق: {successCount}</span>
            <span className="error-text">ناموفق: {failedCount}</span>
            <span className="error-text">فایل نامعتبر: {invalidFileCount}</span>
          </div>
        </section>

        {rows.length > 0 && (
          <section className="resource-form-section resource-bulk-list-section">
            <div className="resource-bulk-list-heading">
              <div>
                <h2>فهرست منابع انتخاب‌شده</h2>
                <p>برای تکمیل یا ویرایش اطلاعات هر منبع، روی آن کلیک کن.</p>
              </div>
              <span>{rows.length} منبع</span>
            </div>

            <div className="resource-bulk-list">
              {rows.map((row, index) => (
                <div className="resource-bulk-list-item" key={row.id}>
                  <button
                    type="button"
                    className="resource-bulk-open-editor"
                    onClick={() => setActiveRowId(row.id)}
                    disabled={submitting}
                  >
                    <span className="resource-bulk-number">{index + 1}</span>

                    <span className="resource-bulk-list-file">
                      <strong>{row.title || row.file.name}</strong>
                      <small>{row.file.name}</small>
                    </span>

                    <span
                      className={`resource-bulk-status ${
                        row.status === "success"
                          ? "success"
                          : row.status === "error" || validateFile(row.file)
                            ? "error"
                            : "pending"
                      }`}
                    >
                      {row.status === "success" ? (
                        <>
                          <CheckCircle size={16} />
                          ثبت شد
                        </>
                      ) : row.status === "error" || validateFile(row.file) ? (
                        <>
                          <XCircle size={16} />
                          نیازمند اصلاح
                        </>
                      ) : (
                        <>
                          <FileText size={16} />
                          آماده ثبت
                        </>
                      )}
                    </span>

                    <span className="resource-bulk-edit-label">
                      <Pencil size={15} />
                      ویرایش
                    </span>
                  </button>

                  <button
                    type="button"
                    className="resource-bulk-remove"
                    onClick={() => removeRow(row.id)}
                    disabled={submitting || row.status === "success"}
                    title="حذف از فهرست"
                    aria-label={`حذف منبع ${index + 1}`}
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        {pageError && (
          <div className="resource-form-message error">
            <AlertCircle size={19} />
            <span>{pageError}</span>
          </div>
        )}

        <div className="resource-form-actions resource-bulk-submit-actions">
          <button
            type="button"
            className="resource-cancel-button"
            onClick={() => navigate("/resources")}
            disabled={submitting}
          >
            انصراف
          </button>

          <button
            type="submit"
            className="resource-submit-button"
            disabled={submitting || !rows.some((row) => row.status !== "success")}
          >
            {submitting ? (
              <>
                <LoaderCircle className="spin" size={19} />
                در حال ثبت منابع...
              </>
            ) : (
              <>
                <Plus size={19} />
                ثبت گروهی منابع
              </>
            )}
          </button>
        </div>
      </form>

      {activeRow && (
        <div
          className="resource-bulk-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !submitting) {
              setActiveRowId(null);
            }
          }}
        >
          <div
            className="resource-bulk-modal"
            role="dialog"
            aria-modal="true"
            aria-label="ویرایش اطلاعات منبع"
          >
            {renderResourceEditor(
              activeRow,
              rows.findIndex((row) => row.id === activeRow.id)
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ResourceBulk;
