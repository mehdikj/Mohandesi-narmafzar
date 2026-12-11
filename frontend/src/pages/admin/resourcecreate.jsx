
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  BookPlus,
  Upload,
  ArrowRight,
  LoaderCircle,
  CheckCircle,
  AlertCircle,
} from "lucide-react";

import {
  getAuthors,
  getCategories,
  createResource,
} from "../../services/resource";

import "./resourcecreate.css";

function ResourceCreate() {
  const navigate = useNavigate();

  const [authors, setAuthors] = useState([]);
  const [categories, setCategories] = useState([]);

  const [loadingData, setLoadingData] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [form, setForm] = useState({
    title: "",
    author_ids: [],
    publisher: "",
    publication_year: "",
    language: "fas",
    category_id: "",
    keywords: "",
    description: "",
    isbn: "",
    cover_url: "",
    status: "DRAFT",
    access_policy: "PUBLIC",
    file: null,
  });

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
            : authorsData.results || []
        );

        setCategories(
          Array.isArray(categoriesData)
            ? categoriesData
            : categoriesData.results || []
        );
      } catch {
        setError("دریافت اطلاعات نویسندگان و دسته‌بندی‌ها ناموفق بود.");
      } finally {
        setLoadingData(false);
      }
    };

    loadFormData();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleAuthorsChange = (event) => {
    const selectedAuthors = Array.from(
      event.target.selectedOptions,
      (option) => option.value
    );

    setForm((previous) => ({
      ...previous,
      author_ids: selectedAuthors,
    }));
  };

  const handleFileChange = (event) => {
    setForm((previous) => ({
      ...previous,
      file: event.target.files[0] || null,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    if (!form.file) {
      setError("انتخاب فایل PDF یا EPUB الزامی است.");
      return;
    }

    if (!form.category_id) {
      setError("لطفاً دسته‌بندی منبع را انتخاب کن.");
      return;
    }

    setSubmitting(true);

    try {
      const resourceData = {
        ...form,
        publication_year: form.publication_year || "",
        category_id: form.category_id,
      };

      const result = await createResource(resourceData);

      setSuccess("منبع با موفقیت ثبت شد.");

      if (result.id) {
        setTimeout(() => {
          navigate(`/resources/${result.id}`);
        }, 1200);
      } else {
        setTimeout(() => {
          navigate("/resources");
        }, 1200);
      }
    } catch (err) {
      const responseData = err.response?.data;

      if (responseData && typeof responseData === "object") {
        const messages = Object.entries(responseData)
          .map(([field, message]) => {
            const detail = Array.isArray(message)
              ? message.join("، ")
              : typeof message === "string"
                ? message
                : JSON.stringify(message);

            return `${field}: ${detail}`;
          })
          .join(" | ");

        setError(messages || "ثبت منبع ناموفق بود.");
      } else {
        setError(
          "ارتباط با سرور برقرار نشد یا ثبت منبع با خطا مواجه شد."
        );
      }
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

  return (
    <div className="resource-create-page" dir="rtl">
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
            <h1>ثبت منبع جدید</h1>
            <p>اطلاعات کتاب یا منبع دیجیتال را وارد کن.</p>
          </div>
        </div>
      </div>

      <form className="resource-create-form" onSubmit={handleSubmit}>
        <section className="resource-form-section">
          <h2>اطلاعات اصلی منبع</h2>

          <div className="resource-form-grid">
            <div className="resource-form-field full-width">
              <label>عنوان منبع *</label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="عنوان کتاب یا منبع"
                required
              />
            </div>

            <div className="resource-form-field">
              <label>نویسندگان</label>
              <select
                multiple
                value={form.author_ids}
                onChange={handleAuthorsChange}
                className="authors-multi-select"
              >
                {authors.map((author) => (
                  <option key={author.id} value={author.id}>
                    {author.name}
                  </option>
                ))}
              </select>
              <small>برای انتخاب چند نویسنده، کلید Ctrl را نگه دار.</small>
            </div>

            <div className="resource-form-field">
              <label>دسته‌بندی *</label>
              <select
                name="category_id"
                value={form.category_id}
                onChange={handleChange}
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
                name="publisher"
                value={form.publisher}
                onChange={handleChange}
                placeholder="نام ناشر"
              />
            </div>

            <div className="resource-form-field">
              <label>سال انتشار</label>
              <input
                type="number"
                name="publication_year"
                value={form.publication_year}
                onChange={handleChange}
                placeholder="مثلاً 1402"
              />
            </div>

            <div className="resource-form-field">
              <label>زبان</label>
              <select
                name="language"
                value={form.language}
                onChange={handleChange}
              >
                <option value="fas">فارسی</option>
                <option value="eng">انگلیسی</option>
                <option value="ara">عربی</option>
              </select>
            </div>

            <div className="resource-form-field">
              <label>شابک (ISBN)</label>
              <input
                name="isbn"
                value={form.isbn}
                onChange={handleChange}
                placeholder="شابک کتاب"
              />
            </div>

            <div className="resource-form-field">
              <label>آدرس تصویر جلد</label>
              <input
                name="cover_url"
                value={form.cover_url}
                onChange={handleChange}
                placeholder="https://example.com/cover.jpg"
              />
            </div>

            <div className="resource-form-field full-width">
              <label>کلمات کلیدی</label>
              <input
                name="keywords"
                value={form.keywords}
                onChange={handleChange}
                placeholder="مثلاً برنامه‌نویسی، کامپیوتر، هوش مصنوعی"
              />
            </div>

            <div className="resource-form-field full-width">
              <label>توضیحات</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                rows={5}
                placeholder="توضیحات مربوط به منبع..."
              />
            </div>
          </div>
        </section>

        <section className="resource-form-section">
          <h2>فایل منبع</h2>

          <label className="resource-file-upload">
            <Upload size={30} />
            <strong>
              {form.file ? form.file.name : "انتخاب فایل PDF یا EPUB"}
            </strong>
            <span>فایل موردنظر را از سیستم انتخاب کن.</span>

            <input
              type="file"
              accept=".pdf,.epub,application/pdf,application/epub+zip"
              onChange={handleFileChange}
              required
            />
          </label>
        </section>

        <section className="resource-form-section">
          <h2>تنظیمات انتشار و دسترسی</h2>

          <div className="resource-form-grid">
            <div className="resource-form-field">
              <label>وضعیت انتشار</label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <option value="DRAFT">پیش‌نویس</option>
                <option value="PUBLISHED">منتشر شده</option>
                <option value="ARCHIVED">بایگانی شده</option>
              </select>
            </div>

            <div className="resource-form-field">
              <label>سطح دسترسی</label>
              <select
                name="access_policy"
                value={form.access_policy}
                onChange={handleChange}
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

        {error && (
          <div className="resource-form-message error">
            <AlertCircle size={19} />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="resource-form-message success">
            <CheckCircle size={19} />
            <span>{success}</span>
          </div>
        )}

        <div className="resource-form-actions">
          <button
            type="button"
            className="resource-cancel-button"
            onClick={() => navigate("/resources")}
          >
            انصراف
          </button>

          <button
            type="submit"
            className="resource-submit-button"
            disabled={submitting}
          >
            {submitting ? (
              <>
                <LoaderCircle className="spin" size={19} />
                در حال ثبت...
              </>
            ) : (
              <>
                <BookPlus size={19} />
                ثبت منبع
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default ResourceCreate;
