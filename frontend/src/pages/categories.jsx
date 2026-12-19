
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Tags,
  BookOpen,
  ArrowLeft,
  RefreshCw,
  Layers3,
  Plus,
  X,
  Save,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getCategories, createCategory } from "../services/resource";
import "./categories.css";

function Categories() {
  const { user, isAuthenticated } = useAuth();

  const role = String(user?.role || "").toUpperCase();
  const canManageCategories =
    isAuthenticated && ["ADMIN", "LIBRARIAN"].includes(role);

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [categoryName, setCategoryName] = useState("");
  const [parentId, setParentId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fetchCategories = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getCategories();

      const data = Array.isArray(response)
        ? response
        : response?.results ?? [];

      setCategories(data);
    } catch (err) {
      console.error("Categories fetch error:", err);
      setError("دریافت دسته‌بندی‌ها با مشکل مواجه شد.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const getCategoryName = (category) => {
    return (
      category.name ||
      category.title ||
      category.category_name ||
      "دسته‌بندی بدون نام"
    );
  };

  const getCategoryDescription = (category) => {
    return (
      category.description ||
      category.details ||
      "برای این دسته‌بندی توضیحی ثبت نشده است."
    );
  };

  const handleCreateCategory = async (event) => {
    event.preventDefault();

    const trimmedName = categoryName.trim();

    if (!trimmedName) {
      setSubmitError("لطفاً نام دسته‌بندی را وارد کنید.");
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError("");
      setSuccessMessage("");

      const createdCategory = await createCategory(
        trimmedName,
        parentId
      );

      setCategories((previousCategories) => [
        ...previousCategories,
        createdCategory,
      ]);

      setCategoryName("");
      setParentId("");
      setShowForm(false);
      setSuccessMessage("دسته‌بندی با موفقیت ثبت شد.");
    } catch (err) {
      console.error("Create category error:", err);

      const responseData = err.response?.data;

      const message =
        responseData?.name?.[0] ||
        responseData?.parent?.[0] ||
        responseData?.detail ||
        responseData?.message ||
        "ثبت دسته‌بندی با مشکل مواجه شد. لطفاً دوباره تلاش کنید.";

      setSubmitError(
        typeof message === "string"
          ? message
          : "اطلاعات واردشده معتبر نیست."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="categories-page" dir="rtl">
      <div className="categories-header">
        <div className="categories-heading">
          <div className="categories-icon">
            <Tags size={27} />
          </div>

          <div>
            <span className="categories-eyebrow">
              دسته‌بندی کتابخانه
            </span>

            <h1>دسته‌بندی‌ها</h1>

            <p>
              موضوعات مختلف کتابخانه را کشف کنید و دنیای تازه‌ای از
              دانش را بشناسید.
            </p>
          </div>
        </div>

        <div className="categories-header-actions">
          {!loading && !error && (
            <div className="categories-count">
              <Layers3 size={18} />
              <span>{categories.length} دسته‌بندی</span>
            </div>
          )}

          {canManageCategories && (
            <button
              type="button"
              className="categories-add-button"
              onClick={() => {
                setShowForm((previous) => !previous);
                setSubmitError("");
                setSuccessMessage("");
              }}
            >
              {showForm ? <X size={18} /> : <Plus size={18} />}
              <span>
                {showForm ? "بستن فرم" : "افزودن دسته‌بندی"}
              </span>
            </button>
          )}
        </div>
      </div>

      {canManageCategories && showForm && (
        <form
          className="categories-create-form"
          onSubmit={handleCreateCategory}
        >
          <div className="categories-form-heading">
            <div className="categories-form-icon">
              <Tags size={21} />
            </div>

            <div>
              <h3>ثبت دسته‌بندی جدید</h3>
              <p>
                نام دسته‌بندی و در صورت نیاز دسته‌بندی والد را مشخص کنید.
              </p>
            </div>
          </div>

          <div className="categories-form-fields">
            <div className="categories-form-field">
              <label htmlFor="category-name">
                نام دسته‌بندی
              </label>

              <input
                id="category-name"
                type="text"
                value={categoryName}
                onChange={(event) =>
                  setCategoryName(event.target.value)
                }
                placeholder="مثلاً علوم کامپیوتر"
                maxLength={150}
                required
                disabled={submitting}
              />
            </div>

            <div className="categories-form-field">
              <label htmlFor="category-parent">
                دسته‌بندی والد
              </label>

              <select
                id="category-parent"
                value={parentId}
                onChange={(event) => setParentId(event.target.value)}
                disabled={submitting}
              >
                <option value="">بدون والد (دسته‌بندی اصلی)</option>

                {categories.map((category) => {
                  const id = category.id ?? category.pk;

                  return (
                    <option key={id} value={id}>
                      {getCategoryName(category)}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {submitError && (
            <div className="categories-form-message error">
              {submitError}
            </div>
          )}

          <div className="categories-form-footer">
            <button
              type="button"
              className="categories-cancel-button"
              onClick={() => {
                setShowForm(false);
                setCategoryName("");
                setParentId("");
                setSubmitError("");
              }}
              disabled={submitting}
            >
              انصراف
            </button>

            <button
              type="submit"
              className="categories-submit-button"
              disabled={submitting}
            >
              <Save size={17} />
              {submitting ? "در حال ثبت..." : "ثبت دسته‌بندی"}
            </button>
          </div>
        </form>
      )}

      {successMessage && (
        <div className="categories-success-message">
          {successMessage}
        </div>
      )}

      {loading && (
        <div className="categories-state">
          <div className="categories-spinner"></div>
          <h3>در حال دریافت دسته‌بندی‌ها...</h3>
          <p>لطفاً کمی صبر کنید.</p>
        </div>
      )}

      {!loading && error && (
        <div className="categories-state">
          <div className="categories-state-icon error">
            <RefreshCw size={28} />
          </div>

          <h3>دریافت اطلاعات ناموفق بود</h3>
          <p>{error}</p>

          <button
            className="categories-retry"
            onClick={fetchCategories}
          >
            <RefreshCw size={17} />
            تلاش مجدد
          </button>
        </div>
      )}

      {!loading && !error && categories.length === 0 && (
        <div className="categories-state">
          <div className="categories-state-icon">
            <BookOpen size={30} />
          </div>

          <h3>هنوز دسته‌بندی‌ای ثبت نشده است</h3>

          <p>
            در حال حاضر دسته‌بندی‌ای در کتابخانه وجود ندارد.
            بعداً دوباره به این صفحه سر بزنید.
          </p>

          <Link to="/resources" className="categories-library-link">
            مشاهده کتابخانه
            <ArrowLeft size={17} />
          </Link>
        </div>
      )}

      {!loading && !error && categories.length > 0 && (
        <div className="categories-grid">
          {categories.map((category, index) => {
            const id = category.id ?? category.pk;

            return (
              <article
                className="category-card"
                key={id ?? index}
              >
                <div className="category-card-top">
                  <div className="category-card-icon">
                    <BookOpen size={25} />
                  </div>

                  <span className="category-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <h3>{getCategoryName(category)}</h3>

                <p>{getCategoryDescription(category)}</p>

                <Link
                  to={
                    id != null
                      ? `/resources?category=${encodeURIComponent(id)}`
                      : "/resources"
                  }
                  className="category-card-link"
                >
                  مشاهده کتابخانه
                  <ArrowLeft size={17} />
                </Link>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default Categories;
