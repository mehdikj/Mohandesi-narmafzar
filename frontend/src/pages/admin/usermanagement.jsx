import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  RefreshCw,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserRoundX,
  Users,
  X,
  Edit3,
  Eye,
  Save,
  LockKeyhole,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import {
  createAdminUser,
  getAdminUser,
  getAdminUsers,
  updateAdminUser,
  updateAdminUserStatus,
} from "../../services/adminUsers";

import "./usermanagement.css";

const ROLE_LABELS = {
  ADMIN: "مدیر کل",
  LIBRARIAN: "کتابدار",
  USER: "کاربر عضو",
};

const ROLE_OPTIONS = [
  { value: "USER", label: "کاربر عضو" },
  { value: "LIBRARIAN", label: "کتابدار" },
];

const FIELD_LABELS = {
  username: "نام کاربری",
  password: "رمز عبور",
  first_name: "نام",
  last_name: "نام خانوادگی",
  email: "ایمیل",
  display_name: "نام نمایشی",
  role: "نقش",
  is_active: "وضعیت حساب",
  detail: "پیام سرور",
  non_field_errors: "قوانین اعتبارسنجی",
};

const PAGE_SIZE = 10;

const EMPTY_FORM = {
  username: "",
  password: "",
  first_name: "",
  last_name: "",
  email: "",
  display_name: "",
  role: "USER",
};

function getErrorMessage(error) {
  const data = error?.response?.data;

  if (typeof data === "string") return data;
  if (data?.detail) return data.detail;

  if (data && typeof data === "object") {
    const messages = Object.entries(data).flatMap(([key, value]) => {
      const label = FIELD_LABELS[key] || key;
      const items = Array.isArray(value) ? value : [value];
      return items.map((item) => `${label}: ${String(item)}`);
    });

    if (messages.length) return messages.join(" | ");
  }

  if (error?.response?.status === 403) {
    return "شما اجازه مدیریت کاربران را ندارید.";
  }

  if (error?.response?.status === 404) {
    return "کاربر موردنظر پیدا نشد.";
  }

  return error?.message || "در ارتباط با سرور خطایی رخ داده است.";
}

function formatDate(value) {
  if (!value) return "ثبت نشده";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "ثبت نشده";

  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(date);
}

function getDisplayName(user) {
  return (
    user?.display_name ||
    [user?.first_name, user?.last_name].filter(Boolean).join(" ") ||
    user?.username ||
    "کاربر بدون نام"
  );
}

function getInitial(user) {
  return getDisplayName(user).trim().charAt(0).toUpperCase() || "ک";
}

function UserManagement() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [page, setPage] = useState(1);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const requestSequence = useRef(0);
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [dialog, setDialog] = useState(null);
  const [activeUser, setActiveUser] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState("");
  const [pendingStatusUser, setPendingStatusUser] = useState(null);
  const [statusLoading, setStatusLoading] = useState(false);

  const pageActiveCount = useMemo(
    () => users.filter((item) => item.is_active).length,
    [users]
  );
  const pageInactiveCount = users.length - pageActiveCount;

  const loadUsers = useCallback(async () => {
    const requestId = ++requestSequence.current;
    setLoading(true);
    setError("");

    try {
      const params = {
        page,
        page_size: PAGE_SIZE,
      };

      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (roleFilter) params.role = roleFilter;
      if (statusFilter !== "") params.is_active = statusFilter;

      const data = await getAdminUsers(params);
      if (requestId !== requestSequence.current) return;

      const results = Array.isArray(data)
        ? data
        : Array.isArray(data?.results)
          ? data.results
          : [];

      setUsers(results);
      setTotalUsers(Number(data?.count ?? results.length));
      setHasNext(Boolean(data?.next));
      setHasPrevious(Boolean(data?.previous));
    } catch (requestError) {
      if (requestId !== requestSequence.current) return;
      setUsers([]);
      setTotalUsers(0);
      setHasNext(false);
      setHasPrevious(false);
      setError(getErrorMessage(requestError));
    } finally {
      if (requestId === requestSequence.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [page, debouncedSearch, roleFilter, statusFilter]);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedSearch(search), 320);
    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    const timeout = window.setTimeout(() => loadUsers(), 0);
    return () => window.clearTimeout(timeout);
  }, [loadUsers, refreshKey]);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!dialog && !pendingStatusUser) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !formLoading && !statusLoading) {
        setDialog(null);
        setPendingStatusUser(null);
        setFormError("");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [dialog, pendingStatusUser, formLoading, statusLoading]);

  const handleRefresh = () => {
    setRefreshing(true);
    setRefreshKey((value) => value + 1);
  };

  const openCreateDialog = () => {
    setActiveUser(null);
    setForm({ ...EMPTY_FORM });
    setFormError("");
    setDialog("create");
  };

  const openViewDialog = async (selectedUser) => {
    setActiveUser(null);
    setFormError("");
    setFormLoading(true);
    setDialog("view");

    try {
      const data = await getAdminUser(selectedUser.id);
      setActiveUser(data);
      setForm({
        ...EMPTY_FORM,
        username: data.username || "",
        first_name: data.first_name || "",
        last_name: data.last_name || "",
        email: data.email || "",
        display_name: data.display_name || "",
        role: data.role || "USER",
      });
    } catch (requestError) {
      setDialog(null);
      setNotice({ type: "error", text: getErrorMessage(requestError) });
    } finally {
      setFormLoading(false);
    }
  };

  const openEditDialog = async (selectedUser) => {
    setActiveUser(null);
    setFormError("");
    setFormLoading(true);
    setDialog("edit");

    try {
      const data = await getAdminUser(selectedUser.id);
      setActiveUser(data);
      setForm({
        ...EMPTY_FORM,
        username: data.username || "",
        first_name: data.first_name || "",
        last_name: data.last_name || "",
        email: data.email || "",
        display_name: data.display_name || "",
        role: data.role || "USER",
      });
    } catch (requestError) {
      setDialog(null);
      setNotice({ type: "error", text: getErrorMessage(requestError) });
    } finally {
      setFormLoading(false);
    }
  };

  const handleFormChange = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const handleFormSubmit = async (event) => {
    event.preventDefault();
    setFormError("");
    setFormLoading(true);

    try {
      if (dialog === "create") {
        const payload = {
          username: form.username.trim(),
          password: form.password,
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          email: form.email.trim(),
          display_name: form.display_name.trim(),
          role: form.role,
        };

        await createAdminUser(payload);
        setNotice({ type: "success", text: "کاربر جدید با موفقیت ایجاد شد." });
        setPage(1);
      } else if (dialog === "edit" && activeUser) {
        const payload = {
          username: form.username.trim(),
          first_name: form.first_name.trim(),
          last_name: form.last_name.trim(),
          email: form.email.trim(),
          display_name: form.display_name.trim(),
          role: form.role,
        };

        await updateAdminUser(activeUser.id, payload);
        setNotice({ type: "success", text: "اطلاعات کاربر با موفقیت به‌روزرسانی شد." });
      }

      setDialog(null);
      setActiveUser(null);
      setRefreshKey((value) => value + 1);
    } catch (requestError) {
      setFormError(getErrorMessage(requestError));
    } finally {
      setFormLoading(false);
    }
  };

  const confirmStatusChange = async () => {
    if (!pendingStatusUser) return;

    setStatusLoading(true);
    try {
      const nextStatus = !pendingStatusUser.is_active;
      await updateAdminUserStatus(pendingStatusUser.id, nextStatus);
      setUsers((current) =>
        current.map((item) =>
          item.id === pendingStatusUser.id
            ? { ...item, is_active: nextStatus }
            : item
        )
      );
      setNotice({
        type: "success",
        text: nextStatus
          ? "حساب کاربر با موفقیت فعال شد."
          : "حساب کاربر با موفقیت غیرفعال شد.",
      });
      setPendingStatusUser(null);
      setRefreshKey((value) => value + 1);
    } catch (requestError) {
      setNotice({ type: "error", text: getErrorMessage(requestError) });
      setPendingStatusUser(null);
    } finally {
      setStatusLoading(false);
    }
  };

  const canManageUser = (selectedUser) =>
    selectedUser.role !== "ADMIN" &&
    String(selectedUser.id) !== String(currentUser?.id);

  const visibleRangeStart = totalUsers === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const visibleRangeEnd = Math.min(page * PAGE_SIZE, totalUsers);

  return (
    <main className="user-management-page" dir="rtl">
      <header className="user-management-header">
        <div className="user-management-heading-copy">
          <span className="user-management-eyebrow">پنل مدیریت کتابخانه</span>
          <h1>مدیریت کاربران</h1>
          <p>حساب‌های کاربری، نقش‌ها و وضعیت دسترسی اعضای کتابخانه را مدیریت کنید.</p>
        </div>

        <div className="user-management-header-actions">
          <button
            type="button"
            className="user-management-secondary-button"
            onClick={handleRefresh}
            disabled={loading || refreshing}
          >
            <RefreshCw size={17} className={refreshing ? "user-management-spin" : ""} />
            به‌روزرسانی
          </button>
          <button
            type="button"
            className="user-management-primary-button"
            onClick={openCreateDialog}
          >
            <UserPlus size={18} />
            ایجاد کاربر
          </button>
        </div>
      </header>

      {notice && (
        <div className={`user-management-notice ${notice.type}`} role="status">
          {notice.type === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{notice.text}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="بستن پیام">
            <X size={17} />
          </button>
        </div>
      )}

      <section className="user-management-stats" aria-label="آمار کاربران">
        <article className="user-management-stat-card total">
          <span className="user-management-stat-icon"><Users size={21} /></span>
          <div>
            <strong>{totalUsers.toLocaleString("fa-IR")}</strong>
            <span>کاربر مطابق فیلترها</span>
          </div>
        </article>
        <article className="user-management-stat-card active">
          <span className="user-management-stat-icon"><UserCheck size={21} /></span>
          <div>
            <strong>{pageActiveCount.toLocaleString("fa-IR")}</strong>
            <span>حساب فعال در این صفحه</span>
          </div>
        </article>
        <article className="user-management-stat-card inactive">
          <span className="user-management-stat-icon"><UserRoundX size={21} /></span>
          <div>
            <strong>{pageInactiveCount.toLocaleString("fa-IR")}</strong>
            <span>حساب غیرفعال در این صفحه</span>
          </div>
        </article>
      </section>

      <section className="user-management-panel">
        <div className="user-management-panel-heading">
          <div>
            <h2>فهرست کاربران</h2>
            <p>جست‌وجو و فیلتر کاربران و مدیریت نقش و وضعیت حساب آن‌ها</p>
          </div>
          <span className="user-management-total-label">
            {totalUsers.toLocaleString("fa-IR")} نتیجه
          </span>
        </div>

        <div className="user-management-toolbar">
          <label className="user-management-search">
            <Search size={18} />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="جست‌وجوی نام، نام کاربری یا ایمیل..."
              aria-label="جست‌وجوی کاربران"
            />
            {search && (
              <button type="button" onClick={() => { setSearch(""); setPage(1); }} aria-label="پاک کردن جست‌وجو">
                <X size={16} />
              </button>
            )}
          </label>

          <label className="user-management-filter">
            <span>نقش</span>
            <select
              value={roleFilter}
              onChange={(event) => { setRoleFilter(event.target.value); setPage(1); }}
              aria-label="فیلتر بر اساس نقش"
            >
              <option value="">همه نقش‌ها</option>
              <option value="ADMIN">مدیر کل</option>
              <option value="LIBRARIAN">کتابدار</option>
              <option value="USER">کاربر عضو</option>
            </select>
          </label>

          <label className="user-management-filter">
            <span>وضعیت</span>
            <select
              value={statusFilter}
              onChange={(event) => { setStatusFilter(event.target.value); setPage(1); }}
              aria-label="فیلتر بر اساس وضعیت حساب"
            >
              <option value="">همه وضعیت‌ها</option>
              <option value="true">فعال</option>
              <option value="false">غیرفعال</option>
            </select>
          </label>
        </div>

        {error && (
          <div className="user-management-error" role="alert">
            <AlertCircle size={19} />
            <span>{error}</span>
            <button type="button" onClick={handleRefresh}>تلاش مجدد</button>
          </div>
        )}

        <div className="user-management-table-scroll">
          <table className="user-management-table">
            <thead>
              <tr>
                <th>کاربر</th>
                <th>ایمیل</th>
                <th>نقش</th>
                <th>وضعیت حساب</th>
                <th>تاریخ عضویت</th>
                <th>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="6" className="user-management-state-cell">
                    <LoaderCircle size={27} className="user-management-spin" />
                    <span>در حال دریافت فهرست کاربران...</span>
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan="6" className="user-management-state-cell empty">
                    <span className="user-management-empty-icon"><Users size={27} /></span>
                    <strong>{error ? "دریافت اطلاعات ناموفق بود" : "کاربری پیدا نشد"}</strong>
                    <span>{error ? "اتصال سرور یا سطح دسترسی را بررسی کنید." : "فیلترها را تغییر دهید یا کاربر جدیدی ایجاد کنید."}</span>
                  </td>
                </tr>
              ) : (
                users.map((item) => {
                  const manageable = canManageUser(item);
                  return (
                    <tr key={item.id}>
                      <td>
                        <div className="user-management-identity">
                          <span className="user-management-avatar">{getInitial(item)}</span>
                          <span className="user-management-identity-text">
                            <strong>{getDisplayName(item)}</strong>
                            <small dir="ltr">@{item.username}</small>
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className="user-management-email" dir="ltr">
                          {item.email || "—"}
                        </span>
                      </td>
                      <td>
                        <span className={`user-management-role ${String(item.role).toLowerCase()}`}>
                          <ShieldCheck size={14} />
                          {ROLE_LABELS[item.role] || item.role}
                        </span>
                      </td>
                      <td>
                        <span className={`user-management-status ${item.is_active ? "enabled" : "disabled"}`}>
                          <i />
                          {item.is_active ? "فعال" : "غیرفعال"}
                        </span>
                      </td>
                      <td>
                        <span className="user-management-date">
                          <CalendarDays size={14} />
                          {formatDate(item.date_joined)}
                        </span>
                      </td>
                      <td>
                        <div className="user-management-row-actions">
                          <button
                            type="button"
                            className="user-management-icon-button view"
                            onClick={() => openViewDialog(item)}
                            disabled={!manageable}
                            title={manageable ? "مشاهده جزئیات کاربر" : "جزئیات این حساب از API قابل دریافت نیست"}
                            aria-label={`مشاهده جزئیات ${item.username}`}
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            type="button"
                            className="user-management-icon-button edit"
                            onClick={() => openEditDialog(item)}
                            disabled={!manageable}
                            title={manageable ? "ویرایش کاربر" : "حساب مدیر کل قابل ویرایش نیست"}
                            aria-label={`ویرایش ${item.username}`}
                          >
                            <Edit3 size={16} />
                          </button>
                          <button
                            type="button"
                            className={`user-management-icon-button ${item.is_active ? "deactivate" : "activate"}`}
                            onClick={() => setPendingStatusUser(item)}
                            disabled={!manageable}
                            title={manageable ? (item.is_active ? "غیرفعال کردن حساب" : "فعال کردن حساب") : "وضعیت این حساب قابل تغییر نیست"}
                            aria-label={`${item.is_active ? "غیرفعال کردن" : "فعال کردن"} ${item.username}`}
                          >
                            {item.is_active ? <UserRoundX size={16} /> : <UserCheck size={16} />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <footer className="user-management-pagination">
          <span>
            نمایش {visibleRangeStart.toLocaleString("fa-IR")} تا {visibleRangeEnd.toLocaleString("fa-IR")} از {totalUsers.toLocaleString("fa-IR")} کاربر
          </span>
          <div>
            <button
              type="button"
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              disabled={!hasPrevious || loading}
            >
              <ChevronRight size={17} />
              قبلی
            </button>
            <span>صفحه {page.toLocaleString("fa-IR")}</span>
            <button
              type="button"
              onClick={() => setPage((value) => value + 1)}
              disabled={!hasNext || loading}
            >
              بعدی
              <ChevronLeft size={17} />
            </button>
          </div>
        </footer>
      </section>

      {dialog && (
        <div
          className="user-management-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !formLoading) {
              setDialog(null);
              setFormError("");
            }
          }}
        >
          <section className="user-management-modal" role="dialog" aria-modal="true" aria-labelledby="user-management-modal-title">
            <header className="user-management-modal-header">
              <div className="user-management-modal-icon">
                {dialog === "create" ? <UserPlus size={21} /> : dialog === "view" ? <Eye size={21} /> : <Edit3 size={21} />}
              </div>
              <div>
                <h2 id="user-management-modal-title">
                  {dialog === "create" ? "ایجاد حساب کاربری" : dialog === "view" ? "جزئیات حساب کاربری" : "ویرایش اطلاعات کاربر"}
                </h2>
                <p>
                  {dialog === "create"
                    ? "اطلاعات اولیه و نقش کاربر جدید را وارد کنید."
                    : activeUser?.username
                      ? dialog === "view" ? `مشاهده اطلاعات حساب ${activeUser.username}` : `ویرایش حساب کاربری ${activeUser.username}`
                      : "در حال دریافت اطلاعات کاربر..."}
                </p>
              </div>
              <button
                type="button"
                className="user-management-modal-close"
                onClick={() => { setDialog(null); setFormError(""); }}
                disabled={formLoading}
                aria-label="بستن پنجره"
              >
                <X size={19} />
              </button>
            </header>

            {formLoading && (dialog === "edit" || dialog === "view") && !activeUser ? (
              <div className="user-management-modal-loading">
                <LoaderCircle size={27} className="user-management-spin" />
                در حال دریافت اطلاعات کاربر...
              </div>
            ) : dialog === "view" && activeUser ? (
              <div className="user-management-view-details">
                <div className="user-management-view-hero">
                  <span className="user-management-view-avatar">{getInitial(activeUser)}</span>
                  <div>
                    <strong>{getDisplayName(activeUser)}</strong>
                    <span dir="ltr">@{activeUser.username}</span>
                  </div>
                  <span className={`user-management-status ${activeUser.is_active ? "enabled" : "disabled"}`}><i />{activeUser.is_active ? "فعال" : "غیرفعال"}</span>
                </div>
                <div className="user-management-view-grid">
                  <div><span>نام</span><strong>{activeUser.first_name || "ثبت نشده"}</strong></div>
                  <div><span>نام خانوادگی</span><strong>{activeUser.last_name || "ثبت نشده"}</strong></div>
                  <div><span>نام نمایشی</span><strong>{activeUser.display_name || "ثبت نشده"}</strong></div>
                  <div><span>ایمیل</span><strong dir="ltr">{activeUser.email || "ثبت نشده"}</strong></div>
                  <div><span>نقش</span><strong>{ROLE_LABELS[activeUser.role] || activeUser.role}</strong></div>
                  <div><span>تاریخ عضویت</span><strong>{formatDate(activeUser.date_joined)}</strong></div>
                </div>
                <div className="user-management-form-actions">
                  <button type="button" className="user-management-cancel-button" onClick={() => { setDialog(null); setActiveUser(null); }}>بستن</button>
                  <button type="button" className="user-management-primary-button" onClick={() => openEditDialog(activeUser)}><Edit3 size={16} /> ویرایش اطلاعات</button>
                </div>
              </div>
            ) : (
              <form className="user-management-form" onSubmit={handleFormSubmit}>
                {dialog === "create" && (
                  <>
                    <label className="user-management-form-field">
                      <span>نام کاربری <b>*</b></span>
                      <input
                        name="username"
                        value={form.username}
                        onChange={handleFormChange}
                        autoComplete="off"
                        required
                        maxLength={150}
                        placeholder="مثلاً ali.reader"
                      />
                    </label>
                    <label className="user-management-form-field">
                      <span>رمز عبور <b>*</b></span>
                      <input
                        name="password"
                        type="password"
                        value={form.password}
                        onChange={handleFormChange}
                        autoComplete="new-password"
                        minLength={8}
                        required
                        placeholder="حداقل ۸ کاراکتر"
                      />
                    </label>
                  </>
                )}

                {dialog === "edit" && activeUser && (
                  <label className="user-management-form-field">
                    <span>نام کاربری <b>*</b></span>
                    <input
                      name="username"
                      value={form.username}
                      onChange={handleFormChange}
                      autoComplete="off"
                      required
                      maxLength={150}
                      dir="ltr"
                      placeholder="نام کاربری یکتا"
                    />
                    <small>تغییر نام کاربری فقط از طریق مدیر کل انجام می‌شود.</small>
                  </label>
                )}

                <div className="user-management-form-grid">
                  <label className="user-management-form-field">
                    <span>نام</span>
                    <input
                      name="first_name"
                      value={form.first_name}
                      onChange={handleFormChange}
                      autoComplete="given-name"
                      maxLength={150}
                      placeholder="نام"
                    />
                  </label>
                  <label className="user-management-form-field">
                    <span>نام خانوادگی</span>
                    <input
                      name="last_name"
                      value={form.last_name}
                      onChange={handleFormChange}
                      autoComplete="family-name"
                      maxLength={150}
                      placeholder="نام خانوادگی"
                    />
                  </label>
                </div>

                <label className="user-management-form-field">
                  <span>نام نمایشی</span>
                  <input
                    name="display_name"
                    value={form.display_name}
                    onChange={handleFormChange}
                    maxLength={150}
                    placeholder="نامی که در محیط کتابخانه نمایش داده می‌شود"
                  />
                </label>

                <label className="user-management-form-field">
                  <span>ایمیل</span>
                  <input
                    name="email"
                    type="email"
                    value={form.email}
                    onChange={handleFormChange}
                    autoComplete="email"
                    maxLength={254}
                    dir="ltr"
                    placeholder="name@example.com"
                  />
                </label>

                <label className="user-management-form-field">
                  <span>نقش کاربر <b>*</b></span>
                  <select name="role" value={form.role} onChange={handleFormChange} required>
                    {ROLE_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                  <small>ایجاد یا واگذاری نقش مدیر کل از این بخش مجاز نیست.</small>
                </label>

                {formError && (
                  <div className="user-management-form-error" role="alert">
                    <AlertCircle size={17} />
                    <span>{formError}</span>
                  </div>
                )}

                <footer className="user-management-form-actions">
                  <button
                    type="button"
                    className="user-management-cancel-button"
                    onClick={() => { setDialog(null); setFormError(""); }}
                    disabled={formLoading}
                  >
                    انصراف
                  </button>
                  <button type="submit" className="user-management-primary-button" disabled={formLoading}>
                    {formLoading ? <LoaderCircle size={17} className="user-management-spin" /> : <Save size={17} />}
                    {formLoading ? "در حال ذخیره..." : dialog === "create" ? "ایجاد کاربر" : "ذخیره تغییرات"}
                  </button>
                </footer>
              </form>
            )}
          </section>
        </div>
      )}

      {pendingStatusUser && (
        <div className="user-management-modal-backdrop" role="presentation">
          <section className="user-management-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="user-management-confirm-title">
            <div className={`user-management-confirm-icon ${pendingStatusUser.is_active ? "warning" : "success"}`}>
              {pendingStatusUser.is_active ? <LockKeyhole size={23} /> : <UserCheck size={23} />}
            </div>
            <h2 id="user-management-confirm-title">
              {pendingStatusUser.is_active ? "غیرفعال‌سازی حساب کاربر" : "فعال‌سازی حساب کاربر"}
            </h2>
            <p>
              {pendingStatusUser.is_active
                ? `آیا مطمئن هستید حساب «${getDisplayName(pendingStatusUser)}» غیرفعال شود؟ کاربر دیگر نمی‌تواند وارد حساب خود شود.`
                : `آیا می‌خواهید حساب «${getDisplayName(pendingStatusUser)}» دوباره فعال شود؟`}
            </p>
            <div className="user-management-confirm-actions">
              <button
                type="button"
                className="user-management-cancel-button"
                onClick={() => setPendingStatusUser(null)}
                disabled={statusLoading}
              >
                انصراف
              </button>
              <button
                type="button"
                className={`user-management-confirm-button ${pendingStatusUser.is_active ? "danger" : "success"}`}
                onClick={confirmStatusChange}
                disabled={statusLoading}
              >
                {statusLoading ? <LoaderCircle size={17} className="user-management-spin" /> : null}
                {statusLoading ? "در حال انجام..." : pendingStatusUser.is_active ? "بله، غیرفعال شود" : "بله، فعال شود"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default UserManagement;
