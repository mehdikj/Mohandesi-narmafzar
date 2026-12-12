
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowRight,
  BookOpen,
  UserRound,
  Layers,
  CalendarDays,
  Building2,
  Hash,
  Languages,
  FileText,
  AlertCircle,
  RefreshCw,
  Pencil,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getResourceById } from "../services/resource";

import "./resourcedetails.css";

function getName(value) {
  if (!value) return "ثبت نشده";

  if (typeof value === "string" || typeof value === "number") {
    return String(value);
  }

  return (
    value.name ||
    value.title ||
    value.full_name ||
    value.display_name ||
    "ثبت نشده"
  );
}

function getAuthors(resource) {
  const authors = resource.author || resource.authors;

  if (Array.isArray(authors)) {
    return authors.map(getName).join("، ") || "ثبت نشده";
  }

  return authors ? getName(authors) : "ثبت نشده";
}

function getDescription(resource) {
  return (
    resource.description ||
    resource.summary ||
    resource.abstract ||
    "توضیحی برای این منبع ثبت نشده است."
  );
}

function getCover(resource) {
  const cover =
    resource.cover_url ||
    resource.cover_image ||
    resource.cover ||
    resource.thumbnail ||
    resource.image;

  if (typeof cover === "string") return cover;

  if (cover && typeof cover === "object") {
    return cover.url || cover.image || "";
  }

  return "";
}

function ResourceDetails() {
  const { id } = useParams();
  const { user, isAuthenticated } = useAuth();

  const role = String(user?.role || "").toUpperCase();

  const canEdit =
    isAuthenticated && ["ADMIN", "LIBRARIAN"].includes(role);

  const [resource, setResource] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchResource = async () => {
    setLoading(true);
    setError("");
    setResource(null);

    try {
      const response = await getResourceById(id);
      setResource(response.data ?? response);
    } catch (err) {
      console.error("Resource details error:", err);
      setError(
        "دریافت اطلاعات این منبع با مشکل مواجه شد. ممکن است منبع وجود نداشته باشد."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResource();
  }, [id]);

  if (loading) {
    return (
      <div className="resource-details-page" dir="rtl">
        <div className="resource-details-state">
          <div className="resource-details-loader" />
          <p>در حال دریافت اطلاعات منبع...</p>
        </div>
      </div>
    );
  }

  if (error || !resource) {
    return (
      <div className="resource-details-page" dir="rtl">
        <Link to="/resources" className="resource-back-link">
          <ArrowRight size={18} />
          بازگشت به منابع کتابخانه
        </Link>

        <div className="resource-details-state resource-details-error">
          <AlertCircle size={42} />
          <h2>دریافت اطلاعات ناموفق بود</h2>
          <p>{error || "اطلاعات این منبع پیدا نشد."}</p>

          <button type="button" onClick={fetchResource}>
            <RefreshCw size={17} />
            تلاش مجدد
          </button>
        </div>
      </div>
    );
  }

  const title =
    resource.title ||
    resource.name ||
    resource.display_name ||
    "بدون عنوان";

  const category = getName(resource.category);
  const author = getAuthors(resource);
  const description = getDescription(resource);
  const cover = getCover(resource);

  const details = [
    {
      label: "ناشر",
      value: resource.publisher,
      icon: Building2,
    },
    {
      label: "سال انتشار",
      value: resource.publication_year || resource.year,
      icon: CalendarDays,
    },
    {
      label: "شابک (ISBN)",
      value: resource.isbn,
      icon: Hash,
    },
    {
      label: "زبان",
      value: resource.language,
      icon: Languages,
    },
    {
      label: "نوع منبع",
      value: resource.resource_type || resource.type,
      icon: FileText,
    },
    {
      label: "تعداد صفحات",
      value: resource.page_count || resource.pages,
      icon: BookOpen,
    },
  ].filter(
    (item) =>
      item.value !== undefined &&
      item.value !== null &&
      item.value !== ""
  );

  return (
    <div className="resource-details-page" dir="rtl">
      <div className="resource-details-toolbar">
        <Link to="/resources" className="resource-back-link">
          <ArrowRight size={18} />
          بازگشت به منابع کتابخانه
        </Link>

        {canEdit && (
          <Link
            to={`/admin/resources/${id}/edit`}
            className="resource-edit-button"
          >
            <Pencil size={17} />
            ویرایش منبع
          </Link>
        )}
      </div>

      <section className="resource-details-card">
        <div className="resource-details-main">
          <div className="resource-details-cover">
            {cover ? (
              <img src={cover} alt={title} />
            ) : (
              <div className="resource-details-cover-placeholder">
                <BookOpen size={65} />
                <span>Digital Library</span>
              </div>
            )}
          </div>

          <div className="resource-details-info">
            <span className="resource-details-eyebrow">
              جزئیات منبع کتابخانه
            </span>

            <h1>{title}</h1>

            <div className="resource-details-tags">
              <span>
                <Layers size={15} />
                {category}
              </span>

              <span>
                <UserRound size={15} />
                {author}
              </span>
            </div>

            <div className="resource-details-description">
              <h2>درباره این منبع</h2>
              <p>{description}</p>
            </div>
          </div>
        </div>

        {details.length > 0 && (
          <div className="resource-extra-details">
            <h2>مشخصات منبع</h2>

            <div className="resource-extra-grid">
              {details.map((item) => {
                const Icon = item.icon;

                return (
                  <div className="resource-extra-item" key={item.label}>
                    <div className="resource-extra-icon">
                      <Icon size={19} />
                    </div>

                    <div>
                      <span>{item.label}</span>
                      <strong>{getName(item.value)}</strong>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export default ResourceDetails;
