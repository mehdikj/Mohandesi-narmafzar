
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  BookOpen,
  ArrowLeft,
  Trash2,
  RefreshCw,
  LogIn,
  Bookmark,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getFavorites, removeFavorite } from "../services/favorites";
import "./favorites.css";

function Favorites() {
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [removingId, setRemovingId] = useState(null);
  const [unauthorized, setUnauthorized] = useState(false);

  const fetchFavorites = useCallback(async () => {
    if (authLoading) return;

    if (!isAuthenticated) {
      setUnauthorized(true);
      setFavorites([]);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");
      setUnauthorized(false);

      const response = await getFavorites();

      const data = Array.isArray(response)
        ? response
        : response?.results ?? [];

      setFavorites(data);
    } catch (err) {
      console.error("Favorites fetch error:", err);

      if (err.response?.status === 401) {
        setUnauthorized(true);
      } else {
        setError("دریافت علاقه‌مندی‌ها با مشکل مواجه شد.");
      }
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, authLoading]);

  useEffect(() => {
    fetchFavorites();
  }, [fetchFavorites]);

  const handleRemoveFavorite = async (resourceId) => {
    if (!resourceId) return;

    try {
      setRemovingId(resourceId);

      await removeFavorite(resourceId);

      setFavorites((previous) =>
        previous.filter(
          (favorite) => favorite.resource !== resourceId
        )
      );
    } catch (err) {
      console.error("Remove favorite error:", err);

      if (err.response?.status === 401) {
        setUnauthorized(true);
      } else {
        setError("حذف کتاب از علاقه‌مندی‌ها انجام نشد.");
      }
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <section className="favorites-page" dir="rtl">
      <div className="favorites-header">
        <div className="favorites-heading">
          <div className="favorites-icon">
            <Heart size={27} />
          </div>

          <div>
            <span className="favorites-eyebrow">
              مجموعه شخصی شما
            </span>

            <h1>علاقه‌مندی‌های من</h1>

            <p>
              کتاب‌هایی که دوست دارید را اینجا نگه دارید و هر زمان
              خواستید دوباره به آن‌ها سر بزنید.
            </p>
          </div>
        </div>

        {!loading && !error && !unauthorized && (
          <div className="favorites-count">
            <Bookmark size={18} />
            <span>{favorites.length} کتاب</span>
          </div>
        )}
      </div>

      {(authLoading || loading) && (
        <div className="favorites-state">
          <div className="favorites-spinner"></div>
          <h3>در حال دریافت علاقه‌مندی‌ها...</h3>
          <p>لطفاً کمی صبر کنید.</p>
        </div>
      )}

      {!authLoading && !loading && unauthorized && (
        <div className="favorites-state">
          <div className="favorites-state-icon">
            <LogIn size={30} />
          </div>

          <h3>برای مشاهده علاقه‌مندی‌ها وارد شوید</h3>

          <p>
            فهرست علاقه‌مندی‌ها مخصوص حساب کاربری شماست.
            برای مشاهده آن ابتدا وارد حساب خود شوید.
          </p>

          <Link
            to="/login"
            state={{ from: { pathname: "/favorites" } }}
            className="favorites-action-link"
          >
            ورود به حساب کاربری
            <ArrowLeft size={17} />
          </Link>
        </div>
      )}

      {!authLoading && !loading && !unauthorized && error && (
        <div className="favorites-state">
          <div className="favorites-state-icon error">
            <RefreshCw size={28} />
          </div>

          <h3>دریافت اطلاعات ناموفق بود</h3>
          <p>{error}</p>

          <button
            className="favorites-action-button"
            onClick={fetchFavorites}
          >
            <RefreshCw size={17} />
            تلاش مجدد
          </button>
        </div>
      )}

      {!authLoading &&
        !loading &&
        !unauthorized &&
        !error &&
        favorites.length === 0 && (
          <div className="favorites-state">
            <div className="favorites-state-icon">
              <Heart size={30} />
            </div>

            <h3>هنوز کتابی به علاقه‌مندی‌ها اضافه نکرده‌اید</h3>

            <p>
              می‌توانید از کتابخانه دیدن کنید و کتاب‌های موردعلاقه
              خود را به این فهرست اضافه کنید.
            </p>

            <Link
              to="/resources"
              className="favorites-action-link"
            >
              رفتن به کتابخانه
              <ArrowLeft size={17} />
            </Link>
          </div>
        )}

      {!authLoading &&
        !loading &&
        !unauthorized &&
        !error &&
        favorites.length > 0 && (
          <div className="favorites-grid">
            {favorites.map((favorite) => {
              const resourceId = favorite.resource;
              const title =
                favorite.resource_title || "کتاب بدون عنوان";

              return (
                <article
                  className="favorite-card"
                  key={favorite.id}
                >
                  <div className="favorite-card-cover">
                    <BookOpen size={42} />
                    <span>کتابخانه دیجیتال</span>
                  </div>

                  <div className="favorite-card-content">
                    <span className="favorite-card-label">
                      <Heart size={13} fill="currentColor" />
                      علاقه‌مندی شما
                    </span>

                    <h3>{title}</h3>

                    <div className="favorite-card-footer">
                      {resourceId ? (
                        <Link
                          to={`/resources/${resourceId}`}
                          className="favorite-view-link"
                        >
                          مشاهده کتاب
                          <ArrowLeft size={16} />
                        </Link>
                      ) : (
                        <span className="favorite-view-link">
                          جزئیات در دسترس نیست
                        </span>
                      )}

                      <button
                        type="button"
                        className="favorite-remove-button"
                        onClick={() =>
                          handleRemoveFavorite(resourceId)
                        }
                        disabled={
                          !resourceId ||
                          removingId === resourceId
                        }
                        title="حذف از علاقه‌مندی‌ها"
                        aria-label={`حذف ${title} از علاقه‌مندی‌ها`}
                      >
                        {removingId === resourceId ? (
                          <span className="favorite-button-spinner"></span>
                        ) : (
                          <Trash2 size={18} />
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
    </section>
  );
}

export default Favorites;
