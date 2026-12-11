
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  UserRound,
  ArrowLeft,
  RefreshCw,
  BookOpen,
  Feather,
} from "lucide-react";

import { getAuthors } from "../services/resource";
import "./authors.css";

function Authors() {
  const [authors, setAuthors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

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

        {!loading && !error && (
          <div className="authors-count">
            <Feather size={18} />
            <span>{authors.length} نویسنده</span>
          </div>
        )}
      </div>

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
                  to="/resources"
                  className="author-card-link"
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

export default Authors;
