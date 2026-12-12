
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  UserRound,
  ArrowLeft,
  RefreshCw,
  BookOpen,
  Feather,
  Plus,
  X,
  Save,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getAuthors, createAuthor } from "../services/resource";
import "./authors.css";

function Authors() {
  const { user, isAuthenticated } = useAuth();

  const role = String(user?.role || "").toUpperCase();
  const canManageAuthors =
    isAuthenticated && ["ADMIN", "LIBRARIAN"].includes(role);

  const [authors, setAuthors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [authorName, setAuthorName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const fetchAuthors = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await getAuthors();

      const data = Array.isArray(response)
        ? response
        : response?.results ?? [];

      setAuthors(data);
    } catch (err) {
      console.error("Authors fetch error:", err);
      setError("دریافت اطلاعات نویسندگان با مشکل مواجه شد.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAuthors();
  }, []);

  const getAuthorName = (author) => {
    return (
      author.full_name ||
      author.name ||
      [author.first_name, author.last_name].filter(Boolean).join(" ") ||
      author.username ||
      "نویسنده بدون نام"
    );
  };

  const getAuthorDescription = (author) => {
    return (
      author.bio ||
      author.biography ||
      author.description ||
      "برای این نویسنده توضیحی ثبت نشده است."
    );
  };

  const handleCreateAuthor = async (event) => {
    event.preventDefault();

    const trimmedName = authorName.trim();

    if (!trimmedName) {
      setSubmitError("لطفاً نام نویسنده را وارد کنید.");
      return;
    }

    try {
      setSubmitting(true);
      setSubmitError("");
      setSuccessMessage("");

      const createdAuthor = await createAuthor(trimmedName);

      setAuthors((previousAuthors) => [
        ...previousAuthors,
        createdAuthor,
      ]);

      setAuthorName("");
      setShowForm(false);
      setSuccessMessage("نویسنده با موفقیت ثبت شد.");
    } catch (err) {
      console.error("Create author error:", err);

      const responseData = err.response?.data;

      const message =
        responseData?.name?.[0] ||
        responseData?.detail ||
        responseData?.message ||
        "ثبت نویسنده با مشکل مواجه شد. لطفاً دوباره تلاش کنید.";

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
    <section className="authors-page" dir="rtl">
      <div className="authors-header">
        <div className="authors-heading">
          <div className="authors-icon">
            <Users size={27} />
          </div>

          <div>
            <span className="authors-eyebrow">
              چهره‌های دنیای کتاب
            </span>

            <h1>نویسندگان</h1>

            <p>
              با نویسندگان آشنا شوید و از دنیای اندیشه و نوشته‌های
              آن‌ها دیدن کنید.
            </p>
          </div>
        </div>

        <div className="authors-header-actions">
          {!loading && !error && (
            <div className="authors-count">
              <Feather size={18} />
              <span>{authors.length} نویسنده</span>
            </div>
          )}

          {canManageAuthors && (
            <button
              type="button"
              className="authors-add-button"
              onClick={() => {
                setShowForm((previous) => !previous);
                setSubmitError("");
                setSuccessMessage("");
              }}
            >
              {showForm ? <X size={18} /> : <Plus size={18} />}
              <span>
                {showForm ? "بستن فرم" : "افزودن نویسنده"}
              </span>
            </button>
          )}
        </div>
      </div>

      {canManageAuthors && showForm && (
        <form
          className="authors-create-form"
          onSubmit={handleCreateAuthor}
        >
          <div className="authors-form-heading">
            <div className="authors-form-icon">
              <UserRound size={21} />
            </div>

            <div>
              <h3>ثبت نویسنده جدید</h3>
              <p>اطلاعات نویسنده را وارد کنید.</p>
            </div>
          </div>

          <div className="authors-form-field">
            <label htmlFor="author-name">نام نویسنده</label>

            <input
              id="author-name"
              type="text"
              value={authorName}
              onChange={(event) => setAuthorName(event.target.value)}
              placeholder="مثلاً صادق هدایت"
              maxLength={150}
              required
              disabled={submitting}
            />
          </div>

          {submitError && (
            <div className="authors-form-message error">
              {submitError}
            </div>
          )}

          <div className="authors-form-footer">
            <button
              type="button"
              className="authors-cancel-button"
              onClick={() => {
                setShowForm(false);
                setAuthorName("");
                setSubmitError("");
              }}
              disabled={submitting}
            >
              انصراف
            </button>

            <button
              type="submit"
              className="authors-submit-button"
              disabled={submitting}
            >
              <Save size={17} />
              {submitting ? "در حال ثبت..." : "ثبت نویسنده"}
            </button>
          </div>
        </form>
      )}

      {successMessage && (
        <div className="authors-success-message">
          {successMessage}
        </div>
      )}

      {loading && (
        <div className="authors-state">
          <div className="authors-spinner"></div>
          <h3>در حال دریافت اطلاعات نویسندگان...</h3>
          <p>لطفاً کمی صبر کنید.</p>
        </div>
      )}

      {!loading && error && (
        <div className="authors-state">
          <div className="authors-state-icon error">
            <RefreshCw size={28} />
          </div>

          <h3>دریافت اطلاعات ناموفق بود</h3>
          <p>{error}</p>

          <button
            className="authors-retry"
            onClick={fetchAuthors}
          >
            <RefreshCw size={17} />
            تلاش مجدد
          </button>
        </div>
      )}

      {!loading && !error && authors.length === 0 && (
        <div className="authors-state">
          <div className="authors-state-icon">
            <BookOpen size={30} />
          </div>

          <h3>هنوز نویسنده‌ای ثبت نشده است</h3>

          <p>
            در حال حاضر اطلاعاتی از نویسندگان در کتابخانه ثبت نشده
            است. بعداً دوباره به این صفحه سر بزنید.
          </p>

          <Link to="/resources" className="authors-library-link">
            مشاهده کتابخانه
            <ArrowLeft size={17} />
          </Link>
        </div>
      )}

      {!loading && !error && authors.length > 0 && (
        <div className="authors-grid">
          {authors.map((author, index) => {
            const id = author.id ?? author.pk;
            const name = getAuthorName(author);

            return (
              <article
                className="author-card"
                key={id ?? index}
              >
                <div className="author-card-top">
                  <div className="author-avatar">
                    <UserRound size={30} />
                  </div>

                  <span className="author-number">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <h3>{name}</h3>

                <p>{getAuthorDescription(author)}</p>

                <Link
                  to={
                    id != null
                      ? `/resources?author=${encodeURIComponent(id)}`
                      : "/resources"
                  }
                  className="author-card-link"
                >
                  مشاهده کتاب‌های این نویسنده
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

export default Authors;
