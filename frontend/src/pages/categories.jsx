
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Tags,
  BookOpen,
  ArrowLeft,
  RefreshCw,
  Layers3,
} from "lucide-react";

import { getCategories } from "../services/resource";
import "./categories.css";

function Categories() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

        {!loading && !error && (
          <div className="categories-count">
            <Layers3 size={18} />
            <span>{categories.length} دسته‌بندی</span>
          </div>
        )}
      </div>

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
                  to="/resources"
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
