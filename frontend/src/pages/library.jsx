
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
  Search,
  BookOpen,
  UserRound,
  Layers,
  RefreshCw,
  AlertCircle,
  BookMarked,
  ArrowLeft,
  Heart,
  FolderOpen,
  ChevronLeft,
} from "lucide-react";

import {
  getResources,
  getCategories,
  getAuthors,
} from "../services/resource";
import { getCollections } from "../services/accessControl";

import {
  getFavorites,
  addFavorite,
  removeFavorite,
} from "../services/favorites";

import "./library.css";

function getList(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

function getName(value) {
  if (!value) return "نامشخص";

  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  return (
    value.name ||
    value.title ||
    value.full_name ||
    value.display_name ||
    "نامشخص"
  );
}

function getResourceTitle(resource) {
  return (
    resource.title ||
    resource.name ||
    resource.display_name ||
    "بدون عنوان"
  );
}

function getResourceAuthor(resource) {
  const author = resource.author || resource.authors;

  if (Array.isArray(author)) {
    return author.map(getName).join("، ") || "نویسنده نامشخص";
  }

  return author ? getName(author) : "نویسنده نامشخص";
}

function getResourceAuthorIds(resource) {
  const authorValue = resource.authors ?? resource.author;

  if (!authorValue) return [];

  const authorList = Array.isArray(authorValue)
    ? authorValue
    : [authorValue];

  return authorList
    .map((author) => {
      if (typeof author === "object" && author !== null) {
        return author.id ?? author.pk;
      }

      return author;
    })
    .filter((id) => id !== undefined && id !== null)
    .map(String);
}

function getResourceCategory(resource) {
  return getName(resource.category);
}

function getResourceDescription(resource) {
  return (
    resource.description ||
    resource.summary ||
    resource.abstract ||
    "توضیحی برای این منبع ثبت نشده است."
  );
}

function ResourceCover({ resource }) {
  const [imageError, setImageError] = useState(false);

  return (
    <div className="library-book-cover">
      {resource.cover_url && !imageError ? (
        <img
          src={resource.cover_url}
          alt={getResourceTitle(resource)}
          onError={() => setImageError(true)}
          loading="lazy"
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

function Library() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const selectedCategory = searchParams.get("category") || "all";
  const selectedAuthor = searchParams.get("author") || "all";

  const [resources, setResources] = useState([]);
  const [categories, setCategories] = useState([]);
  const [authors, setAuthors] = useState([]);
  const [collections, setCollections] = useState([]);

  const [favoriteIds, setFavoriteIds] = useState(new Set());
  const [favoriteLoadingId, setFavoriteLoadingId] = useState(null);
  const [favoriteError, setFavoriteError] = useState("");

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchLibraryData = async () => {
    setLoading(true);
    setError("");

    try {
      const [resourcesResponse, categoriesResponse, authorsResponse, collectionsResponse] =
        await Promise.all([
          getResources(),
          getCategories(),
          getAuthors(),
          getCollections({ page: 1, page_size: 100 }).catch(() => []),
        ]);

      setResources(getList(resourcesResponse));
      setCategories(getList(categoriesResponse));
      setAuthors(getList(authorsResponse));
      setCollections(getList(collectionsResponse).filter((item) => item.is_active !== false));
    } catch (err) {
      console.error("Library loading error:", err);

      setError(
        "دریافت اطلاعات کتابخانه با مشکل مواجه شد. لطفاً دوباره تلاش کن."
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchUserFavorites = async () => {
    try {
      const response = await getFavorites();
      const data = getList(response);

      setFavoriteIds(
        new Set(
          data
            .map((favorite) => String(favorite.resource))
            .filter((id) => id !== "undefined" && id !== "null")
        )
      );
    } catch (err) {
      if (err.response?.status !== 401) {
        console.error("Favorites loading error:", err);
      }

      setFavoriteIds(new Set());
    }
  };

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      fetchLibraryData();
      fetchUserFavorites();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  const handleFavoriteToggle = async (event, resourceId) => {
    event.preventDefault();
    event.stopPropagation();

    if (resourceId === undefined || resourceId === null) return;

    const id = String(resourceId);
    const isFavorite = favoriteIds.has(id);

    try {
      setFavoriteLoadingId(id);
      setFavoriteError("");

      if (isFavorite) {
        await removeFavorite(resourceId);

        setFavoriteIds((previous) => {
          const updated = new Set(previous);
          updated.delete(id);
          return updated;
        });
      } else {
        await addFavorite(resourceId);

        setFavoriteIds((previous) => {
          const updated = new Set(previous);
          updated.add(id);
          return updated;
        });
      }
    } catch (err) {
      console.error("Favorite update error:", err);

      if (err.response?.status === 401) {
        navigate("/login");
      } else {
        setFavoriteError(
          isFavorite
            ? "حذف کتاب از علاقه‌مندی‌ها ناموفق بود."
            : "افزودن کتاب به علاقه‌مندی‌ها ناموفق بود."
        );
      }
    } finally {
      setFavoriteLoadingId(null);
    }
  };

  const filteredResources = useMemo(() => {
    return resources.filter((resource) => {
      const title = getResourceTitle(resource).toLowerCase();
      const author = getResourceAuthor(resource).toLowerCase();
      const category = getResourceCategory(resource).toLowerCase();
      const description = getResourceDescription(resource).toLowerCase();

      const searchValue = search.trim().toLowerCase();

      const matchesSearch =
        !searchValue ||
        title.includes(searchValue) ||
        author.includes(searchValue) ||
        category.includes(searchValue) ||
        description.includes(searchValue);

      const resourceCategoryId =
        typeof resource.category === "object" && resource.category !== null
          ? String(resource.category.id ?? resource.category.pk ?? "")
          : String(resource.category ?? "");

      const matchesCategory =
        selectedCategory === "all" ||
        resourceCategoryId === selectedCategory;

      const resourceAuthorIds = getResourceAuthorIds(resource);

      const matchesAuthor =
        selectedAuthor === "all" ||
        resourceAuthorIds.includes(selectedAuthor);

      return matchesSearch && matchesCategory && matchesAuthor;
    });
  }, [resources, search, selectedCategory, selectedAuthor]);

  const handleCategoryChange = (event) => {
    const params = new URLSearchParams(searchParams);
    const value = event.target.value;

    if (value === "all") {
      params.delete("category");
    } else {
      params.set("category", value);
    }

    setSearchParams(params);
  };

  const handleAuthorChange = (event) => {
    const params = new URLSearchParams(searchParams);
    const value = event.target.value;

    if (value === "all") {
      params.delete("author");
    } else {
      params.set("author", value);
    }

    setSearchParams(params);
  };

  return (
    <div className="library-page" dir="rtl">
      <section className="library-heading">
        <div className="library-heading-icon">
          <BookOpen size={30} />
        </div>

        <div>
          <span className="library-eyebrow">دنیای دانش در دسترس تو</span>
          <h1>منابع کتابخانه</h1>
          <p>
            کتاب‌ها، مقالات و منابع علمی موردنظرت را در کتابخانه دیجیتال پیدا کن.
          </p>
        </div>
      </section>

      <section className="library-stats">
        <div className="library-stat-card">
          <div className="library-stat-icon">
            <BookOpen size={21} />
          </div>
          <div>
            <strong>{resources.length}</strong>
            <span>منابع موجود</span>
          </div>
        </div>

        <div className="library-stat-card">
          <div className="library-stat-icon">
            <Layers size={21} />
          </div>
          <div>
            <strong>{categories.length}</strong>
            <span>دسته‌بندی‌ها</span>
          </div>
        </div>

        <div className="library-stat-card">
          <div className="library-stat-icon">
            <UserRound size={21} />
          </div>
          <div>
            <strong>{authors.length}</strong>
            <span>نویسندگان</span>
          </div>
        </div>
      </section>

      {collections.length > 0 && (
        <section className="library-collections-ribbon" aria-label="مجموعه‌های منابع">
          <div className="library-collections-ribbon-heading">
            <div className="library-collections-ribbon-title">
              <span className="library-collections-ribbon-icon"><FolderOpen size={18} /></span>
              <div>
                <h2>مجموعه‌های منابع</h2>
                <p>مجموعه‌های موضوعی کتابخانه</p>
              </div>
            </div>
            <Link to="/collections" className="library-collections-view-all">
              مشاهده همه <ChevronLeft size={16} />
            </Link>
          </div>
          <div className="library-collections-ribbon-track">
            {collections.map((collection) => (
              <Link
                key={collection.id}
                to={`/collections?selected=${collection.id}`}
                className="library-collection-chip"
                title={collection.description || collection.name}
              >
                <span className="library-collection-chip-icon"><Layers size={16} /></span>
                <span className="library-collection-chip-copy">
                  <strong>{collection.name}</strong>
                  <small>{collection.description || "مشاهده مشخصات مجموعه"}</small>
                </span>
                <ChevronLeft size={16} className="library-collection-chip-arrow" />
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="library-toolbar">
        <div className="library-search">
          <Search size={20} />
          <input
            type="text"
            placeholder="جست‌وجوی عنوان، نویسنده یا موضوع..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        <select
          className="library-category-select"
          value={selectedCategory}
          onChange={handleCategoryChange}
        >
          <option value="all">تمام دسته‌بندی‌ها</option>

          {categories.map((category) => (
            <option
              key={category.id ?? category.pk ?? getName(category)}
              value={String(category.id ?? category.pk ?? "")}
            >
              {getName(category)}
            </option>
          ))}
        </select>

        <select
          className="library-category-select"
          value={selectedAuthor}
          onChange={handleAuthorChange}
        >
          <option value="all">تمام نویسندگان</option>

          {authors.map((author) => {
            const authorId = author.id ?? author.pk;

            return (
              <option key={authorId} value={String(authorId)}>
                {getName(author)}
              </option>
            );
          })}
        </select>

        <button
          className="library-refresh-button"
          type="button"
          onClick={fetchLibraryData}
          disabled={loading}
          title="بارگذاری مجدد"
        >
          <RefreshCw size={18} />
        </button>
      </section>

      <div className="library-results-heading">
        <h2>فهرست منابع</h2>
        {!loading && <span>{filteredResources.length} نتیجه</span>}
      </div>

      {favoriteError && (
        <div className="library-favorite-error" role="alert">
          <AlertCircle size={17} />
          <span>{favoriteError}</span>
        </div>
      )}

      {loading ? (
        <div className="library-state">
          <div className="library-loader" />
          <p>در حال دریافت منابع کتابخانه...</p>
        </div>
      ) : error ? (
        <div className="library-state library-error">
          <AlertCircle size={38} />
          <h3>خطا در دریافت اطلاعات</h3>
          <p>{error}</p>
          <button type="button" onClick={fetchLibraryData}>
            تلاش مجدد
          </button>
        </div>
      ) : resources.length === 0 ? (
        <div className="library-state library-empty">
          <BookMarked size={48} />
          <h3>هنوز منبعی در کتابخانه ثبت نشده است</h3>
          <p>
            به محض اضافه شدن کتاب‌ها و منابع، آن‌ها را در این قسمت مشاهده می‌کنی.
          </p>
        </div>
      ) : filteredResources.length === 0 ? (
        <div className="library-state library-empty">
          <Search size={42} />
          <h3>نتیجه‌ای پیدا نشد</h3>
          <p>عبارت جست‌وجو یا فیلترهای انتخاب‌شده را تغییر بده.</p>
        </div>
      ) : (
        <div className="library-grid">
          {filteredResources.map((resource, index) => {
            const resourceId = resource.id ?? resource.pk;

            const isFavorite =
              resourceId !== undefined &&
              resourceId !== null &&
              favoriteIds.has(String(resourceId));

            const isProcessing =
              String(favoriteLoadingId) === String(resourceId);

            const cardContent = (
              <>
                <ResourceCover resource={resource} />

                <div className="library-book-info">
                  <span className="library-book-category">
                    {getResourceCategory(resource)}
                  </span>

                  <h3>{getResourceTitle(resource)}</h3>

                  <p className="library-book-description">
                    {getResourceDescription(resource)}
                  </p>

                  <div className="library-book-author">
                    <UserRound size={15} />
                    <span>{getResourceAuthor(resource)}</span>
                  </div>

                  <div className="library-book-more">
                    <span>مشاهده جزئیات</span>
                    <ArrowLeft size={16} />
                  </div>
                </div>
              </>
            );

            const favoriteButton = (
              <button
                type="button"
                className={`library-favorite-button ${
                  isFavorite ? "is-active" : ""
                }`}
                onClick={(event) =>
                  handleFavoriteToggle(event, resourceId)
                }
                disabled={isProcessing || resourceId == null}
                title={
                  isFavorite
                    ? "حذف از علاقه‌مندی‌ها"
                    : "افزودن به علاقه‌مندی‌ها"
                }
                aria-label={
                  isFavorite
                    ? "حذف از علاقه‌مندی‌ها"
                    : "افزودن به علاقه‌مندی‌ها"
                }
                aria-pressed={isFavorite}
              >
                <Heart
                  size={20}
                  fill={isFavorite ? "currentColor" : "none"}
                />
              </button>
            );

            return resourceId !== undefined && resourceId !== null ? (
              <Link
                to={`/resources/${resourceId}`}
                className="library-book-card"
                key={resourceId}
              >
                {favoriteButton}
                {cardContent}
              </Link>
            ) : (
              <article
                className="library-book-card"
                key={`resource-${index}`}
              >
                {favoriteButton}
                {cardContent}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Library;
