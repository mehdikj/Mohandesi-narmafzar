import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BadgeCheck,
  CalendarClock,
  Check,
  CircleUserRound,
  CalendarDays,
  CreditCard,
  Filter,
  History,
  LoaderCircle,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRound,
  Users,
  WalletCards,
  X,
} from "lucide-react";

import { getAdminUsers } from "../../services/adminUsers";
import {
  createAdminSubscription,
  getAdminSubscriptionPlans,
  getAdminSubscriptions,
  runAdminSubscriptionAction,
} from "../../services/subscriptions";
import {
  formatDate,
  formatDuration,
  getErrorMessage,
  getSubscriptionStatus,
  fetchAllPages,
} from "../subscriptions/subscriptionUtils";

import "./adminsubscriptions.css";

const STATUS_OPTIONS = [
  { value: "", label: "همه وضعیت‌ها" },
  { value: "ACTIVE", label: "فعال" },
  { value: "CANCELLED", label: "لغوشده" },
  { value: "EXPIRED", label: "پایان‌یافته" },
];

const userLabel = (user) => {
  if (!user) return "کاربر";
  const name = user.display_name || [user.first_name, user.last_name].filter(Boolean).join(" ");
  return name ? `${name} (@${user.username})` : `@${user.username}`;
};


function AdminSubscriptions() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [plans, setPlans] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [filters, setFilters] = useState({ status: "", plan: "", user: "" });
  const [appliedFilters, setAppliedFilters] = useState({ status: "", plan: "", user: "" });
  const [userSearch, setUserSearch] = useState("");
  const [createDialog, setCreateDialog] = useState(false);
  const [createForm, setCreateForm] = useState({ user: "", plan: "", start_date: "" });
  const [dialogError, setDialogError] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionTarget, setActionTarget] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [selectedDetails, setSelectedDetails] = useState(null);

  const selectedUser = useMemo(
    () => users.find((user) => String(user.id) === String(appliedFilters.user)) || null,
    [users, appliedFilters.user]
  );
  const filteredUsers = useMemo(() => {
    const query = userSearch.trim().toLocaleLowerCase();
    if (!query) return users;
    return users.filter((user) => [user.username, user.first_name, user.last_name, user.display_name, user.email]
      .some((value) => String(value || "").toLocaleLowerCase().includes(query)));
  }, [users, userSearch]);

  const loadBaseData = useCallback(async () => {
    const [planResponse, userResponse] = await Promise.all([
      fetchAllPages(getAdminSubscriptionPlans),
      fetchAllPages(getAdminUsers),
    ]);
    setPlans(planResponse);
    setUsers(userResponse);
  }, []);

  const loadSubscriptions = useCallback(async (params, refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const items = await fetchAllPages(getAdminSubscriptions, params);
      setSubscriptions(items);
    } catch (requestError) {
      setError(getErrorMessage(requestError, "دریافت فهرست اشتراک‌ها ممکن نشد."));
      setSubscriptions([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        await loadBaseData();
      } catch (requestError) {
        if (mounted) setNotice({ type: "error", text: getErrorMessage(requestError, "اطلاعات پایه برای مدیریت اشتراک دریافت نشد.") });
      }
      if (mounted) await loadSubscriptions({});
    };
    init();
    return () => { mounted = false; };
  }, [loadBaseData, loadSubscriptions]);

  useEffect(() => {
    if (!createDialog && !actionTarget && !selectedDetails) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onEscape = (event) => {
      if (event.key !== "Escape" || saving || actionBusy) return;
      setCreateDialog(false);
      setActionTarget(null);
      setSelectedDetails(null);
    };
    window.addEventListener("keydown", onEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onEscape);
    };
  }, [createDialog, actionTarget, selectedDetails, saving, actionBusy]);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(null), 5200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  const toQueryParams = (value) => {
    const params = {};
    if (value.status) params.status = value.status;
    if (value.plan) params.plan = value.plan;
    if (value.user) params.user = value.user;
    return params;
  };

  const applyFilters = () => {
    setAppliedFilters({ ...filters });
    loadSubscriptions(toQueryParams(filters), true);
  };

  const clearFilters = () => {
    const empty = { status: "", plan: "", user: "" };
    setFilters(empty);
    setAppliedFilters(empty);
    loadSubscriptions({}, true);
  };

  const openCreate = () => {
    const firstActivePlan = plans.find((plan) => plan.is_active !== false);
    setCreateForm({
      user: "",
      plan: firstActivePlan ? String(firstActivePlan.id) : "",
      start_date: "",
    });
    setDialogError("");
    setUserSearch("");
    setCreateDialog(true);
  };

  const submitCreate = async (event) => {
    event.preventDefault();
    if (!createForm.user || !createForm.plan) {
      setDialogError("انتخاب کاربر و طرح اشتراک الزامی است.");
      return;
    }
    const user = users.find((item) => String(item.id) === String(createForm.user));
    if (user?.is_active === false) {
      setDialogError("برای کاربر غیرفعال نمی‌توان اشتراک ایجاد کرد.");
      return;
    }
    setSaving(true);
    setDialogError("");
    try {
      const payload = {
        user: Number(createForm.user),
        plan: Number(createForm.plan),
      };
      if (createForm.start_date) {
        const startDate = new Date(createForm.start_date);
        if (Number.isNaN(startDate.getTime())) throw new Error("تاریخ شروع معتبر نیست.");
        payload.start_date = startDate.toISOString();
      }
      await createAdminSubscription(payload);
      setCreateDialog(false);
      setNotice({ type: "success", text: "اشتراک برای کاربر انتخاب‌شده ایجاد شد." });
      await loadSubscriptions(toQueryParams(appliedFilters), true);
    } catch (requestError) {
      setDialogError(getErrorMessage(requestError, "ایجاد اشتراک انجام نشد."));
    } finally {
      setSaving(false);
    }
  };

  const confirmAction = async () => {
    if (!actionTarget) return;
    setActionBusy(true);
    try {
      await runAdminSubscriptionAction(actionTarget.subscription.id, actionTarget.action);
      setNotice({ type: "success", text: `عملیات «${actionTarget.label}» روی اشتراک ثبت شد.` });
      setActionTarget(null);
      await loadSubscriptions(toQueryParams(appliedFilters), true);
    } catch (requestError) {
      setNotice({ type: "error", text: getErrorMessage(requestError, "عملیات روی اشتراک انجام نشد.") });
    } finally {
      setActionBusy(false);
    }
  };

  const activeCount = subscriptions.filter((item) => getSubscriptionStatus(item).tone === "active").length;
  const inactiveCount = subscriptions.length - activeCount;
  const activePlans = plans.filter((plan) => plan.is_active !== false);
  const activeUsersCount = users.filter((user) => user.is_active !== false).length;

  return (
    <main className="admin-subscriptions-page">
      <section className="admin-subscriptions-hero">
        <div className="admin-subscriptions-hero-copy"><span className="admin-subscriptions-eyebrow"><ShieldCheck size={14} /> مدیریت اشتراک کاربران</span><h1>اشتراک‌ها و تمدید عضویت</h1><p>برای هر کاربر اشتراک ایجاد کن، وضعیت تمدید را کنترل کن و اقدامات مدیریتی را ثبت کن.</p><div className="admin-subscriptions-hero-meta"><span><Users size={15} /> {new Intl.NumberFormat("fa-IR").format(users.length)} حساب کاربری بارگذاری‌شده</span><span><BadgeCheck size={15} /> عملیات فقط برای مدیر کل</span></div></div>
        <div className="admin-subscriptions-hero-art" aria-hidden="true"><div className="hero-art-ring ring-a" /><div className="hero-art-ring ring-b" /><span className="hero-art-card"><WalletCards size={42} /></span><span className="hero-art-star">✦</span></div>
      </section>

      {notice && <div className={`admin-subscriptions-toast ${notice.type}`} role="status"><span>{notice.type === "success" ? <Check size={17} /> : <AlertCircle size={17} />}</span>{notice.text}<button type="button" onClick={() => setNotice(null)} aria-label="بستن پیام"><X size={16} /></button></div>}
      {error && <div className="admin-subscriptions-error"><AlertCircle size={18} /><span>{error}</span><button type="button" onClick={applyFilters}>تلاش دوباره</button></div>}

      <section className="admin-subscriptions-stats"><article><span className="stat-icon indigo"><History size={21} /></span><div><small>نتیجه‌های فعلی</small><strong>{new Intl.NumberFormat("fa-IR").format(subscriptions.length)}</strong></div></article><article><span className="stat-icon green"><BadgeCheck size={21} /></span><div><small>اشتراک معتبر در نتایج</small><strong>{new Intl.NumberFormat("fa-IR").format(activeCount)}</strong></div></article><article><span className="stat-icon amber"><CalendarClock size={21} /></span><div><small>سایر وضعیت‌ها</small><strong>{new Intl.NumberFormat("fa-IR").format(inactiveCount)}</strong></div></article><article><span className="stat-icon blue"><CircleUserRound size={21} /></span><div><small>کاربران فعال</small><strong>{new Intl.NumberFormat("fa-IR").format(activeUsersCount)}</strong></div></article></section>

      <section className="admin-subscriptions-panel">
        <div className="admin-subscriptions-panel-head"><div><span className="admin-subscriptions-section-kicker">فهرست و عملیات</span><h2>مدیریت اشتراک کاربران</h2><p>فیلترها را تنظیم کن یا از طریق دکمه زیر اشتراک جدید بساز.</p></div><div className="admin-subscriptions-panel-actions"><button type="button" className="admin-subscriptions-ghost" onClick={() => loadSubscriptions(toQueryParams(appliedFilters), true)} disabled={refreshing}>{refreshing ? <LoaderCircle size={16} className="admin-subscriptions-spin" /> : <RefreshCw size={16} />} تازه‌سازی</button><button type="button" className="admin-subscriptions-primary" onClick={openCreate}><Plus size={17} /> ایجاد اشتراک</button></div></div>

        <div className="admin-subscriptions-filterbar">
          <label><span>وضعیت</span><select value={filters.status} onChange={(event) => setFilters((current) => ({ ...current, status: event.target.value }))}>{STATUS_OPTIONS.map((item) => <option value={item.value} key={item.value}>{item.label}</option>)}</select></label>
          <label><span>طرح</span><select value={filters.plan} onChange={(event) => setFilters((current) => ({ ...current, plan: event.target.value }))}><option value="">همه طرح‌ها</option>{plans.map((plan) => <option value={plan.id} key={plan.id}>{plan.name}</option>)}</select></label>
          <label className="filter-user"><span>کاربر (برای نمایش زمینه رکورد)</span><select value={filters.user} onChange={(event) => setFilters((current) => ({ ...current, user: event.target.value }))}><option value="">همه کاربران</option>{users.map((user) => <option value={user.id} key={user.id}>{userLabel(user)}{user.is_active === false ? " — غیرفعال" : ""}</option>)}</select></label>
          <div className="admin-subscriptions-filter-buttons"><button type="button" className="admin-subscriptions-primary" onClick={applyFilters}><Filter size={15} /> اعمال</button><button type="button" className="admin-subscriptions-clear" onClick={clearFilters}>پاک‌کردن</button></div>
        </div>

        <div className="admin-subscriptions-api-note"><AlertCircle size={17} /><div><strong>محدودیت پاسخ API را در نظر داشته باش</strong><span>endpoint فهرست مدیریتی، اطلاعات کاربر را در خروجی هر اشتراک برنمی‌گرداند. با انتخاب کاربر در فیلتر بالا، نتایج به همان کاربر محدود می‌شوند؛ نام کاربر برای رکوردهای بدون فیلتر جعل یا حدس زده نمی‌شود.</span></div></div>

        <div className="admin-subscriptions-results-heading"><strong>نتایج اشتراک‌ها</strong><span>{new Intl.NumberFormat("fa-IR").format(subscriptions.length)} رکورد</span>{selectedUser && <em><UserRound size={13} /> {userLabel(selectedUser)}</em>}</div>
        {loading ? <div className="admin-subscriptions-loading"><LoaderCircle className="admin-subscriptions-spin" size={27} /> در حال دریافت اشتراک‌ها...</div> : subscriptions.length === 0 ? <div className="admin-subscriptions-empty"><CalendarDays size={28} /><strong>اشتراکی با این فیلترها پیدا نشد</strong><span>فیلترها را تغییر بده یا برای کاربر موردنظر اشتراک جدیدی بساز.</span><button type="button" onClick={openCreate}><Plus size={16} /> ایجاد اشتراک</button></div> : (
          <div className="admin-subscriptions-list">
            {subscriptions.map((subscription) => {
              const status = getSubscriptionStatus(subscription);
              const plan = subscription.plan || plans.find((item) => String(item.id) === String(subscription.plan));
              const canCancel = subscription.status === "ACTIVE";
              const isValid = Boolean(subscription.is_valid);
              return <article className="admin-subscription-record" key={subscription.id}>
                <div className="admin-sub-record-main"><span className="admin-sub-record-icon"><CreditCard size={19} /></span><div><strong>{plan?.name || "طرح اشتراک"}</strong><small>شناسه اشتراک: {subscription.id}</small></div></div>
                <div className="admin-sub-record-date"><small>شروع اعتبار</small><strong>{formatDate(subscription.start_date, true)}</strong></div>
                <div className="admin-sub-record-date"><small>پایان اعتبار</small><strong>{formatDate(subscription.end_date, true)}</strong></div>
                <div className="admin-sub-record-status"><span className={`admin-sub-status-pill ${status.tone}`}>{status.label}</span><small>{isValid ? "دارای اعتبار در لحظه دریافت" : "اعتبار فعلی تأیید نشده"}</small></div>
                <div className="admin-sub-record-actions"><button type="button" className="detail" onClick={() => setSelectedDetails({ subscription, plan })}>جزئیات</button>{subscription.status !== "ACTIVE" && <button type="button" className="activate" onClick={() => setActionTarget({ subscription, action: "activate", label: "فعال‌سازی" })}>فعال‌سازی</button>}<button type="button" className="renew" onClick={() => setActionTarget({ subscription, action: "renew", label: "تمدید" })}>تمدید</button>{canCancel && <button type="button" className="cancel" onClick={() => setActionTarget({ subscription, action: "cancel", label: "لغو" })}>لغو</button>}</div>
              </article>;
            })}
          </div>
        )}
      </section>
      <footer className="admin-subscriptions-footnote"><ShieldCheck size={15} /><span>فعال‌سازی و تمدید توسط مدیر، تاریخ پایان را بر اساس مدت طرح محاسبه می‌کند. عملیات از طریق API ثبت می‌شود و وضعیت نهایی بعد از دریافت مجدد اطلاعات نمایش داده خواهد شد.</span></footer>

      {createDialog && <div className="admin-subscriptions-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setCreateDialog(false); }}><section className="admin-subscriptions-modal" role="dialog" aria-modal="true" aria-labelledby="admin-create-sub-title"><header><div><span className="modal-icon"><Plus size={21} /></span><div><h2 id="admin-create-sub-title">ایجاد اشتراک برای کاربر</h2><p>اطلاعات اشتراک در سمت سرور ثبت و پایان اعتبار محاسبه می‌شود.</p></div></div><button type="button" onClick={() => setCreateDialog(false)} aria-label="بستن" disabled={saving}><X size={18} /></button></header><form onSubmit={submitCreate}>
        <label className="admin-subscriptions-field"><span>جست‌وجوی کاربر</span><div className="admin-user-search"><Search size={16} /><input value={userSearch} onChange={(event) => setUserSearch(event.target.value)} placeholder="نام، نام کاربری یا ایمیل..." /></div></label>
        <label className="admin-subscriptions-field"><span>انتخاب کاربر</span><select value={createForm.user} onChange={(event) => setCreateForm((current) => ({ ...current, user: event.target.value }))} required><option value="">یک کاربر انتخاب کن</option>{filteredUsers.map((user) => <option value={user.id} key={user.id} disabled={user.is_active === false}>{userLabel(user)}{user.is_active === false ? " — غیرفعال و غیرقابل انتخاب" : ""}</option>)}</select></label>
        <label className="admin-subscriptions-field"><span>طرح اشتراک</span><select value={createForm.plan} onChange={(event) => setCreateForm((current) => ({ ...current, plan: event.target.value }))} required><option value="">انتخاب طرح فعال</option>{activePlans.map((plan) => <option value={plan.id} key={plan.id}>{plan.name} — {formatDuration(plan.duration_days)}</option>)}</select></label>
        <label className="admin-subscriptions-field"><span>تاریخ شروع (اختیاری)</span><input type="datetime-local" value={createForm.start_date} onChange={(event) => setCreateForm((current) => ({ ...current, start_date: event.target.value }))} /><small>در صورت خالی‌بودن، زمان فعلی سرور به‌عنوان شروع ثبت می‌شود.</small></label>
        <div className="admin-create-subscription-note"><CalendarClock size={16} /><span>تاریخ پایان به‌صورت خودکار و بر اساس مدت طرح انتخابی توسط بک‌اند محاسبه می‌شود.</span></div>
        {dialogError && <div className="admin-subscriptions-inline-error"><AlertCircle size={16} />{dialogError}</div>}
        <div className="admin-subscriptions-modal-actions"><button type="button" className="admin-subscriptions-ghost" onClick={() => setCreateDialog(false)} disabled={saving}>انصراف</button><button type="submit" className="admin-subscriptions-primary" disabled={saving || !activePlans.length}>{saving ? <LoaderCircle size={16} className="admin-subscriptions-spin" /> : <Check size={16} />} ثبت اشتراک</button></div>
      </form></section></div>}

      {actionTarget && <div className="admin-subscriptions-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !actionBusy) setActionTarget(null); }}><section className="admin-subscriptions-confirm" role="alertdialog" aria-modal="true" aria-labelledby="admin-sub-action-title"><span className="admin-sub-confirm-icon"><AlertCircle size={25} /></span><h2 id="admin-sub-action-title">تأیید {actionTarget.label} اشتراک</h2><p>{actionTarget.action === "renew" ? `اشتراک «${actionTarget.subscription.plan?.name || plans.find((p) => p.id === actionTarget.subscription.plan)?.name || "انتخاب‌شده"}» تمدید شود؟ مدت طرح به تاریخ پایان فعلی اضافه خواهد شد (در صورت معتبر بودن)، در غیر این صورت از زمان فعلی محاسبه می‌شود.` : actionTarget.action === "activate" ? "این اشتراک از زمان فعلی فعال می‌شود و تاریخ پایان بر اساس مدت طرح دوباره محاسبه خواهد شد." : "این اشتراک لغو می‌شود. برای بازگرداندن آن باید از عملیات فعال‌سازی استفاده شود."}</p><div className="admin-subscriptions-modal-actions"><button type="button" className="admin-subscriptions-ghost" onClick={() => setActionTarget(null)} disabled={actionBusy}>انصراف</button><button type="button" className="admin-subscriptions-primary" onClick={confirmAction} disabled={actionBusy}>{actionBusy ? <LoaderCircle size={16} className="admin-subscriptions-spin" /> : <Check size={16} />} تأیید عملیات</button></div></section></div>}

      {selectedDetails && <div className="admin-subscriptions-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedDetails(null); }}><section className="admin-subscriptions-detail-modal" role="dialog" aria-modal="true" aria-labelledby="admin-sub-detail-title"><header><div><span className="modal-icon"><CalendarClock size={20} /></span><div><h2 id="admin-sub-detail-title">جزئیات اشتراک #{selectedDetails.subscription.id}</h2><p>اطلاعات کامل برگشتی از API</p></div></div><button type="button" onClick={() => setSelectedDetails(null)} aria-label="بستن"><X size={18} /></button></header><div className="admin-sub-detail-grid"><div><small>نام طرح</small><strong>{selectedDetails.subscription.plan?.name || selectedDetails.plan?.name || "—"}</strong></div><div><small>شناسه طرح</small><strong>{selectedDetails.subscription.plan?.id || selectedDetails.subscription.plan || "—"}</strong></div><div><small>وضعیت</small><strong><span className={`admin-sub-status-pill ${getSubscriptionStatus(selectedDetails.subscription).tone}`}>{getSubscriptionStatus(selectedDetails.subscription).label}</span></strong></div><div><small>اعتبار در لحظه پاسخ</small><strong>{selectedDetails.subscription.is_valid ? "معتبر" : "نامعتبر"}</strong></div><div><small>شروع</small><strong>{formatDate(selectedDetails.subscription.start_date, true)}</strong></div><div><small>پایان</small><strong>{formatDate(selectedDetails.subscription.end_date, true)}</strong></div><div><small>تاریخ ایجاد</small><strong>{formatDate(selectedDetails.subscription.created_at, true)}</strong></div></div><p className="admin-sub-detail-note"><AlertCircle size={15} /> نام و شناسه کاربر در serializer این endpoint ارسال نمی‌شود؛ از فیلتر کاربر برای تعیین صاحب رکورد استفاده کن.</p></section></div>}
    </main>
  );
}

export default AdminSubscriptions;
