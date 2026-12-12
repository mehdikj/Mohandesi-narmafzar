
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
  UserRound,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getFavorites, removeFavorite } from "../services/favorites";
import { getResources } from "../services/resource";
import "./favorites.css";

function getResourceId(favorite) {
  const resource = favorite.resource;

  if (resource && typeof resource === "object") {
    return resource.id ?? resource.pk;
  }

  return resource;
}

function getResourceData(favorite) {
  return favorite.resource_data ||
    (typeof favorite.resource === "object" ? favorite.resource : null);
}

function getResourceTitle(favorite) {
  const resource = getResourceData(favorite);

  return (
    resource?.title ||
    resource?.name ||
    favorite.resource_title ||
    "کتاب بدون عنوان"
  );
}

function getResourceCover(favorite) {
  const resource = getResourceData(favorite);

  return (
    resource?.cover_url ||
    resource?.cover ||
    favorite.resource_cover_url ||
    favorite.cover_url ||
    ""
  );
}

function getResourceAuthor(favorite) {
  const resource = getResourceData(favorite);
  const authors = resource?.authors || resource?.author;

  if (Array.isArray(authors)) {
    return (
      authors
        .map((author) =>
          typeof author === "object"
            ? author.name || author.title || "نامشخص"
            : String(author)
        )
        .join("، ") || "نویسنده نامشخص"
    );
  }

  if (authors) {
    return typeof authors === "object"
      ? authors.name || authors.title || "نویسنده نامشخص"
      : String(authors);
  }

  return favorite.resource_author || "نویسنده نامشخص";
}

function FavoriteCover({ favorite, title }) {
  const [imageError, setImageError] = useState(false);
  const coverUrl = getResourceCover(favorite);

  useEffect(() => {
    setImageError(false);
  }, [coverUrl]);

  return (
    <div className="favorite-card-cover">
      {coverUrl && !imageError ? (
        <img
          src={coverUrl}
          alt={title}
          loading="lazy"
          onError={() => setImageError(true)}
        />
      ) : (
        <>
          <BookOpen size={42} />
          <span>Digital Library</span>
        </>
      )}
    </div>
  );
}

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

      const favoritesResponse = await getFavorites();

      const favoriteList = Array.isArray(favoritesResponse)
        ? favoritesResponse
        : favoritesResponse?.results ??
          favoritesResponse?.data ??
          [];

      let resources = [];

      try {
        const resourcesResponse = await getResources();

        resources = Array.isArray(resourcesResponse)
          ? resourcesResponse
          : resourcesResponse?.results ??
            resourcesResponse?.data ??
            [];
      } catch (resourceError) {
        console.error(
          "Could not load library resources:",
          resourceError
        );
      }

      const resourceMap = new Map(
        resources.map((resource) => [
          String(resource.id ?? resource.pk),
          resource,
        ])
      );

      const enrichedFavorites = favoriteList.map((favorite) => {
        const resourceId = getResourceId(favorite);
        const resourceData =
          typeof favorite.resource === "object"
            ? favorite.resource
            : resourceMap.get(String(resourceId));

        return {
          ...favorite,
          resource_data: resourceData || null,
        };
      });

      setFavorites(enrichedFavorites);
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
    if (resourceId == null) return;

    try {
      setRemovingId(String(resourceId));
      setError("");

      await removeFavorite(resourceId);

      setFavorites((previous) =>
        previous.filter(
          (favorite) =>
            String(getResourceId(favorite)) !== String(resourceId)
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
    <div className="favorites-page" dir="rtl">
      <section className="favorites-header">
        <div className="favorites-heading">
          <div className="favorites-icon">
            <Heart size={28} />
          </div>

          <div>
            <span className="favorites-eyebrow">
              مجموعه شخصی شما
            </span>

            <h1>علاقه‌مندی‌های من</h1>

            <p>
              کتاب‌های موردعلاقه‌ات را یکجا نگه دار و هر زمان خواستی
              دوباره به آن‌ها سر بزن.
            </p>
          </div>
        </div>

        {!loading && !error && !unauthorized && (
          <div className="favorites-count">
            <Bookmark size={18} />
            <span>{favorites.length} کتاب</span>
          </div>
        )}
      </section>

      {(authLoading || loading) && (
        <div className="favorites-state">
          <div className="favorites-spinner" />
          <h3>در حال دریافت علاقه‌مندی‌ها...</h3>
          <p>لطفاً کمی صبر کن.</p>
        </div>
      )}

      {!authLoading && !loading && unauthorized && (
        <div className="favorites-state">
          <div className="favorites-state-icon">
            <LogIn size={30} />
          </div>

          <h3>برای مشاهده علاقه‌مندی‌ها وارد شو</h3>

          <p>
            فهرست علاقه‌مندی‌ها مخصوص حساب کاربری توست.
            برای مشاهده آن ابتدا وارد حساب خودت شو.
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
            <AlertCircle size={30} />
          </div>

          <h3>دریافت اطلاعات ناموفق بود</h3>
          <p>{error}</p>

          <button
            className="favorites-action-button"
            onClick={fetchFavorites}
            type="button"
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

            <h3>هنوز کتابی به علاقه‌مندی‌ها اضافه نکرده‌ای</h3>

            <p>
              از کتابخانه دیدن کن و کتاب‌های موردعلاقه‌ات را
              به این فهرست اضافه کن.
            </p>

            <Link to="/resources" className="favorites-action-link">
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
          <>
            <div className="favorites-results-heading">
              <h2>کتاب‌های ذخیره‌شده</h2>
              <span>{favorites.length} نتیجه</span>
            </div>

            <div className="favorites-grid">
              {favorites.map((favorite, index) => {
                const resourceId = getResourceId(favorite);
                const title = getResourceTitle(favorite);
                const author = getResourceAuthor(favorite);

                return (
                  <article
                    className="favorite-card"
                    key={favorite.id ?? resourceId ?? index}
                  >
                    <FavoriteCover
                      favorite={favorite}
                      title={title}
                    />

                    <div className="favorite-card-content">
                      <span className="favorite-card-label">
                        <Heart size={13} fill="currentColor" />
                        علاقه‌مندی شما
                      </span>

                      <h3>{title}</h3>

                      <div className="favorite-card-author">
                        <UserRound size={15} />
                        <span>{author}</span>
                      </div>

                      <div className="favorite-card-footer">
                        {resourceId != null ? (
                          <Link
                            to={`/resources/${resourceId}`}
                            className="favorite-view-link"
                          >
                            مشاهده جزئیات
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
                            resourceId == null ||
                            removingId === String(resourceId)
                          }
                          title="حذف از علاقه‌مندی‌ها"
                          aria-label={`حذف ${title} از علاقه‌مندی‌ها`}
                        >
                          {removingId === String(resourceId) ? (
                            <span className="favorite-button-spinner" />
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
          </>
        )}
    </div>
  );
}

export default Favorites;
