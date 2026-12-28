import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  FolderOpen,
  Layers3,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  Save,
  ShieldCheck,
  Trash2,
  X,
  Edit3,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { getResources } from "../services/resource";
import {
  createCollection,
  deleteCollection,
  getCollections,
  updateCollection,
} from "../services/accessControl";

import "./collections.css";

const ACCESS_POLICIES = [
  { value: "PUBLIC", label: "عمومی" },
  { value: "REGISTERED_ONLY", label: "فقط کاربران واردشده" },
  { value: "SUBSCRIPTION_LIMITED", label: "محدود به اشتراک" },
  { value: "GROUP_SPECIFIC", label: "گروه‌های مشخص" },
  { value: "CONFIDENTIAL", label: "محرمانه" },
];

const normalizeList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  if (Array.isArray(data?.data)) return data.data;
  return [];
};

async function getAllPages(fetchPage) {
  const items = [];
  let page = 1;

  while (page <= 25) {
    const response = await fetchPage({ page, page_size: 100 });
    if (Array.isArray(response)) {
      items.push(...response);
      break;
    }

    items.push(...normalizeList(response));
    if (!response?.next) break;
    page += 1;
  }

  return items;
}

function getErrorMessage(error) {
  const data = error?.response?.data;
  if (typeof data === "string") return data;
  if (data?.detail) return data.detail;
  if (data && typeof data === "object") {
    const messages = Object.entries(data).flatMap(([key, value]) =>
      (Array.isArray(value) ? value : [value]).map((item) => `${key}: ${String(item)}`)
    );
    if (messages.length) return messages.join("، ");
  }
  return error?.message || "عملیات انجام نشد. دوباره تلاش کنید.";
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR", { dateStyle: "medium" }).format(date);
}

function CollectionPage() {
  const { user, isAuthenticated } = useAuth();
  const [searchParams] = useSearchParams();
  const selectedFromUrl = searchParams.get("selected");
  const role = String(user?.role || "").toUpperCase();
  const canManage = isAuthenticated && ["ADMIN", "LIBRARIAN"].includes(role);

  const [collections, setCollections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialog, setDialog] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [saving, setSaving] = useState(false);
  const [dialogError, setDialogError] = useState("");
  const [resourceOptions, setResourceOptions] = useState([]);
  const [resourceLoading, setResourceLoading] = useState(false);
  const [resourceSearch, setResourceSearch] = useState("");
  const [form, setForm] = useState({
    name: "",
    description: "",
    access_policy: "GROUP_SPECIFIC",
    is_active: true,
    resource_ids: [],
  });

  const loadCollections = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");

    try {
      const data = await getAllPages(getCollections);
      setCollections(data);
    } catch (requestError) {
      setError(getErrorMessage(requestError));
      setCollections([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => loadCollections(), 0);
    return () => window.clearTimeout(timeout);
  }, [loadCollections]);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!selectedFromUrl || loading) return;
    const timeout = window.setTimeout(() => {
      document.getElementById(`collection-${selectedFromUrl}`)?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    }, 80);
    return () => window.clearTimeout(timeout);
  }, [selectedFromUrl, loading, collections]);

  const filteredCollections = useMemo(() => collections.filter((item) => {
    const query = search.trim().toLocaleLowerCase();
    const matchesSearch = !query || `${item.name || ""} ${item.description || ""}`.toLocaleLowerCase().includes(query);
    const matchesStatus = statusFilter === "all" || (statusFilter === "active" ? item.is_active : !item.is_active);
    return matchesSearch && matchesStatus;
  }), [collections, search, statusFilter]);

  const openCreate = async () => {
    setForm({ name: "", description: "", access_policy: "GROUP_SPECIFIC", is_active: true, resource_ids: [] });
    setDialogError("");
    setResourceSearch("");
    setDialog({ mode: "create" });
    setResourceLoading(true);
    try {
      const data = await getAllPages(getResources);
      setResourceOptions(data);
    } catch (requestError) {
      setResourceOptions([]);
      setDialogError(`فهرست منابع بارگذاری نشد؛ می‌توانید مجموعه را بدون انتخاب منبع بسازید. ${getErrorMessage(requestError)}`);
    } finally {
      setResourceLoading(false);
    }
  };

  const openEdit = (collection) => {
    setForm({
      name: collection.name || "",
      description: collection.description || "",
      access_policy: collection.access_policy || "GROUP_SPECIFIC",
      is_active: Boolean(collection.is_active),
      resource_ids: [],
    });
    setDialogError("");
    setDialog({ mode: "edit", collection });
  };

  const toggleResource = (resourceId) => {
    setForm((current) => ({
      ...current,
      resource_ids: current.resource_ids.includes(Number(resourceId))
        ? current.resource_ids.filter((id) => id !== Number(resourceId))
        : [...current.resource_ids, Number(resourceId)],
    }));
  };

  const saveCollection = async (event) => {
    event.preventDefault();
    if (!form.name.trim()) {
      setDialogError("نام مجموعه را وارد کنید.");
      return;
    }

    setSaving(true);
    setDialogError("");
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        access_policy: form.access_policy,
        is_active: form.is_active,
      };

      if (dialog.mode === "create") {
        payload.resource_ids = form.resource_ids;
        await createCollection(payload);
      } else {
        // The current API does not return resource_ids on GET. Omit them on PATCH
        // so an edit cannot accidentally detach resources already in the collection.
        await updateCollection(dialog.collection.id, payload);
      }

      setDialog(null);
      setNotice({
        type: "success",
        text: dialog.mode === "create" ? "مجموعه منابع با موفقیت ساخته شد." : "اطلاعات مجموعه به‌روزرسانی شد.",
      });
      await loadCollections(true);
    } catch (requestError) {
      setDialogError(getErrorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };

  const removeCollection = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteCollection(deleteTarget.id);
      setDeleteTarget(null);
      setNotice({ type: "success", text: "مجموعه منابع حذف شد." });
      await loadCollections(true);
    } catch (requestError) {
      setNotice({ type: "error", text: getErrorMessage(requestError) });
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const activeCount = collections.filter((item) => item.is_active).length;

  return (
    <main className="collections-page" dir="rtl">
      <header className="collections-header">
        <div className="collections-heading-icon"><FolderOpen size={29} /></div>
        <div className="collections-heading-copy">
          <span className="collections-eyebrow">کتابخانه دیجیتال</span>
          <h1>مجموعه منابع</h1>
          <p>منابع مرتبط را در مجموعه‌های مستقل و موضوعی سازمان‌دهی کنید.</p>
        </div>
        {canManage && (
          <button type="button" className="collections-primary-button" onClick={openCreate}>
            <Plus size={18} /> ساخت مجموعه
          </button>
        )}
      </header>

      {notice && (
        <div className={`collections-notice ${notice.type}`} role="status">
          {notice.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="بستن پیام"><X size={17} /></button>
        </div>
      )}

      <section className="collections-overview" aria-label="آمار مجموعه‌ها">
        <article className="collections-overview-card">
          <span className="collections-overview-icon"><Layers3 size={20} /></span>
          <div><strong>{collections.length.toLocaleString("fa-IR")}</strong><span>مجموعه قابل مشاهده</span></div>
        </article>
        <article className="collections-overview-card">
          <span className="collections-overview-icon active"><ShieldCheck size={20} /></span>
          <div><strong>{activeCount.toLocaleString("fa-IR")}</strong><span>مجموعه فعال</span></div>
        </article>
        <div className="collections-overview-actions">
          <button type="button" className="collections-refresh-button" onClick={() => loadCollections(true)} disabled={loading || refreshing}>
            <RefreshCw size={17} className={refreshing ? "collections-spin" : ""} />
            به‌روزرسانی
          </button>
        </div>
      </section>

      {canManage && (
        <div className="collections-api-note">
          <AlertCircle size={17} />
          <span>در پاسخ فعلی API، فهرست منابع هر مجموعه برگردانده نمی‌شود. بنابراین ویرایش مشخصات مجموعه، ارتباط منابع فعلی را تغییر نمی‌دهد؛ انتخاب منابع هنگام ساخت مجموعه در دسترس است.</span>
        </div>
      )}

      <section className="collections-panel">
        <div className="collections-panel-heading">
          <div>
            <h2>فهرست مجموعه‌ها</h2>
            <p>{canManage ? "مجموعه‌ها را ایجاد و مشخصات آن‌ها را مدیریت کنید." : "مجموعه‌های فعال کتابخانه را مرور کنید."}</p>
          </div>
          <span className="collections-result-count">{filteredCollections.length.toLocaleString("fa-IR")} مورد</span>
        </div>

        <div className="collections-toolbar">
          <label className="collections-search">
            <Search size={18} />
            <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جست‌وجوی نام یا توضیحات مجموعه..." aria-label="جست‌وجوی مجموعه‌ها" />
            {search && <button type="button" onClick={() => setSearch("")} aria-label="پاک کردن جست‌وجو"><X size={15} /></button>}
          </label>
          {canManage && (
            <select className="collections-status-filter" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="فیلتر وضعیت مجموعه">
              <option value="all">همه وضعیت‌ها</option>
              <option value="active">فعال</option>
              <option value="inactive">غیرفعال</option>
            </select>
          )}
        </div>

        {error ? (
          <div className="collections-state error"><AlertCircle size={28} /><strong>دریافت مجموعه‌ها ناموفق بود</strong><span>{error}</span><button type="button" onClick={() => loadCollections()}>تلاش مجدد</button></div>
        ) : loading ? (
          <div className="collections-state"><LoaderCircle size={28} className="collections-spin" /><span>در حال دریافت مجموعه‌ها...</span></div>
        ) : filteredCollections.length === 0 ? (
          <div className="collections-state empty">
            <FolderOpen size={34} />
            <strong>{collections.length ? "مجموعه‌ای مطابق جست‌وجو پیدا نشد" : "هنوز مجموعه‌ای ساخته نشده است"}</strong>
            <span>{canManage ? "با ساخت اولین مجموعه، آن را در این بخش و نوار مجموعه‌های کتابخانه خواهید دید." : "به‌زودی مجموعه‌های فعال کتابخانه در این بخش نمایش داده می‌شوند."}</span>
            {canManage && <button type="button" className="collections-primary-button" onClick={openCreate}><Plus size={17} /> ساخت اولین مجموعه</button>}
          </div>
        ) : (
          <div className="collections-grid">
            {filteredCollections.map((collection) => {
              const selected = String(selectedFromUrl || "") === String(collection.id);
              const policyLabel = ACCESS_POLICIES.find((item) => item.value === collection.access_policy)?.label || collection.access_policy;
              return (
                <article id={`collection-${collection.id}`} key={collection.id} className={`collection-card ${selected ? "selected" : ""} ${collection.is_active ? "" : "inactive"}`}>
                  <div className="collection-card-topline">
                    <span className="collection-card-icon"><FolderOpen size={20} /></span>
                    <span className={`collection-status ${collection.is_active ? "active" : "inactive"}`}><i />{collection.is_active ? "فعال" : "غیرفعال"}</span>
                  </div>
                  <h3>{collection.name}</h3>
                  <p className="collection-card-description">{collection.description || "برای این مجموعه توضیحی ثبت نشده است."}</p>
                  <div className="collection-card-meta">
                    <span><ShieldCheck size={14} /> {policyLabel}</span>
                    <span><BookOpen size={14} /> ایجاد {formatDate(collection.created_at)}</span>
                  </div>
                  {canManage && (
                    <div className="collection-card-actions">
                      <button type="button" onClick={() => openEdit(collection)}><Edit3 size={15} /> ویرایش مشخصات</button>
                      <button type="button" className="delete" onClick={() => setDeleteTarget(collection)} aria-label={`حذف مجموعه ${collection.name}`}><Trash2 size={15} /> حذف</button>
                    </div>
                  )}
                  {!canManage && <Link className="collection-card-link" to={`/collections?selected=${collection.id}`}>مشاهده مجموعه <ChevronLeft size={16} /></Link>}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {dialog && (
        <div className="collections-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setDialog(null); }}>
          <section className="collections-modal" role="dialog" aria-modal="true" aria-labelledby="collections-modal-title">
            <header className="collections-modal-header">
              <div><span className="collections-eyebrow">مدیریت کتابخانه</span><h2 id="collections-modal-title">{dialog.mode === "create" ? "ساخت مجموعه منابع" : "ویرایش مجموعه منابع"}</h2></div>
              <button type="button" onClick={() => setDialog(null)} disabled={saving} aria-label="بستن"><X size={19} /></button>
            </header>
            <form onSubmit={saveCollection} className="collections-form">
              <label className="collections-field"><span>نام مجموعه <b>*</b></span><input autoFocus value={form.name} onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))} maxLength={200} required placeholder="مثلاً منابع هوش مصنوعی" /></label>
              <label className="collections-field"><span>توضیحات</span><textarea rows={3} value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} placeholder="هدف و محتوای این مجموعه را توضیح دهید..." /></label>
              <label className="collections-field"><span>سیاست دسترسی</span><select value={form.access_policy} onChange={(event) => setForm((current) => ({ ...current, access_policy: event.target.value }))}>{ACCESS_POLICIES.map((policy) => <option key={policy.value} value={policy.value}>{policy.label}</option>)}</select></label>
              <label className="collections-active-toggle"><input type="checkbox" checked={form.is_active} onChange={(event) => setForm((current) => ({ ...current, is_active: event.target.checked }))} /><span><strong>مجموعه فعال باشد</strong><small>مجموعه غیرفعال برای کاربران عادی نمایش داده نمی‌شود.</small></span></label>

              {dialog.mode === "create" && (
                <div className="collections-resource-picker">
                  <div className="collections-resource-heading"><strong>افزودن منابع به مجموعه</strong><small>انتخاب منابع اختیاری است.</small></div>
                  <label className="collections-resource-search"><Search size={15} /><input value={resourceSearch} onChange={(event) => setResourceSearch(event.target.value)} placeholder="جست‌وجوی منبع..." /></label>
                  {resourceLoading ? <div className="collections-resource-state"><LoaderCircle size={18} className="collections-spin" /> دریافت منابع...</div> : (
                    <div className="collections-resource-list">
                      {resourceOptions.filter((resource) => !resourceSearch || String(resource.title || "").toLowerCase().includes(resourceSearch.toLowerCase())).map((resource) => (
                        <label key={resource.id} className="collections-resource-option"><input type="checkbox" checked={form.resource_ids.includes(Number(resource.id))} onChange={() => toggleResource(resource.id)} /><span>{resource.title || `منبع #${resource.id}`}</span><small>{resource.status === "PUBLISHED" ? "منتشرشده" : resource.status === "ARCHIVED" ? "بایگانی" : "پیش‌نویس"}</small></label>
                      ))}
                      {!resourceOptions.length && <span className="collections-resource-state">منبع قابل انتخابی دریافت نشد.</span>}
                    </div>
                  )}
                  <small className="collections-selected-count">{form.resource_ids.length.toLocaleString("fa-IR")} منبع انتخاب شده</small>
                </div>
              )}

              {dialogError && <div className="collections-dialog-error"><AlertCircle size={16} /><span>{dialogError}</span></div>}
              <footer className="collections-modal-actions">
                <button type="button" className="collections-cancel-button" onClick={() => setDialog(null)} disabled={saving}>انصراف</button>
                <button type="submit" className="collections-primary-button" disabled={saving}>{saving ? <LoaderCircle size={17} className="collections-spin" /> : <Save size={17} />}{saving ? "در حال ذخیره..." : "ذخیره مجموعه"}</button>
              </footer>
            </form>
          </section>
        </div>
      )}

      {deleteTarget && (
        <div className="collections-modal-backdrop" role="presentation">
          <section className="collections-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="collections-delete-title">
            <span className="collections-confirm-icon"><Trash2 size={22} /></span>
            <h2 id="collections-delete-title">حذف مجموعه منابع</h2>
            <p>مجموعه «{deleteTarget.name}» حذف شود؟ این عملیات قابل بازگشت نیست.</p>
            <div className="collections-modal-actions"><button type="button" className="collections-cancel-button" onClick={() => setDeleteTarget(null)} disabled={saving}>انصراف</button><button type="button" className="collections-danger-button" onClick={removeCollection} disabled={saving}>{saving ? <LoaderCircle size={16} className="collections-spin" /> : <Trash2 size={16} />} حذف مجموعه</button></div>
          </section>
        </div>
      )}
    </main>
  );
}

export default CollectionPage;
