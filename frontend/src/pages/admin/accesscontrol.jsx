import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileText,
  KeyRound,
  LoaderCircle,
  Plus,
  RefreshCw,
  ScrollText,
  Search,
  Save,
  ShieldCheck,
  Trash2,
  UserMinus,
  UserPlus,
  Users,
  UsersRound,
  X,
  Edit3,
} from "lucide-react";

import { getAdminUser, getAdminUsers } from "../../services/adminUsers";
import { getResources } from "../../services/resource";
import {
  addAccessGroupMember,
  createAccessGrant,
  createAccessGroup,
  deleteAccessGroup,
  getAccessGrants,
  getAccessGroups,
  getAuditLogs,
  getCollections,
  removeAccessGroupMember,
  revokeAccessGrant,
  updateAccessGroup,
} from "../../services/accessControl";

import "./accesscontrol.css";

const OPERATIONS = [
  { value: "VIEW_METADATA", label: "مشاهده اطلاعات منبع" },
  { value: "DOWNLOAD", label: "دانلود فایل منبع" },
  { value: "MANAGE_RESOURCE", label: "مدیریت و ویرایش منبع" },
];

const OPERATION_LABELS = {
  VIEW_METADATA: "مشاهده اطلاعات منبع",
  PREVIEW: "پیش‌نمایش (بدون مسیر اجرایی در نسخه فعلی)",
  READ: "مطالعه آنلاین (در رابط فعلی فعال نیست)",
  DOWNLOAD: "دانلود فایل منبع",
  MANAGE_RESOURCE: "مدیریت و ویرایش منبع",
};

const ACTION_LABELS = {
  USER_CREATED: "ایجاد کاربر",
  USER_ROLE_CHANGED: "تغییر نقش کاربر",
  USER_STATUS_CHANGED: "تغییر وضعیت حساب",
  PASSWORD_CHANGED: "تغییر رمز عبور",
  ACCESS_GROUP_CREATED: "ایجاد گروه دسترسی",
  ACCESS_GROUP_UPDATED: "ویرایش گروه دسترسی",
  ACCESS_GROUP_DELETED: "حذف گروه دسترسی",
  ACCESS_GROUP_MEMBER_ADDED: "افزودن عضو به گروه",
  ACCESS_GROUP_MEMBER_REMOVED: "حذف عضو از گروه",
  ACCESS_GRANT_CREATED: "ایجاد مجوز دسترسی",
  ACCESS_GRANT_REVOKED: "لغو مجوز دسترسی",
  RESOURCE_CREATED: "ایجاد منبع",
  RESOURCE_UPDATED: "ویرایش منبع",
  RESOURCE_DELETED: "حذف منبع",
  RESOURCE_PUBLISHED: "انتشار منبع",
  RESOURCE_ARCHIVED: "بایگانی منبع",
  RESOURCE_RESTORED: "بازیابی منبع از بایگانی",
  RESOURCE_STATUS_CHANGED: "تغییر وضعیت منبع",
  RESOURCE_ACCESS_POLICY_CHANGED: "تغییر سیاست دسترسی منبع",
  RESOURCE_FILE_REPLACED: "جایگزینی فایل منبع",
  RESOURCE_BULK_REGISTERED: "ثبت گروهی منابع",
  RESOURCE_BULK_REGISTRATION_FAILED: "خطا در ثبت گروهی منابع",
  COLLECTION_CREATED: "ایجاد مجموعه منابع",
  COLLECTION_UPDATED: "ویرایش مجموعه منابع",
  COLLECTION_DELETED: "حذف مجموعه منابع",
  CATEGORY_CREATED: "ایجاد دسته‌بندی",
  TAG_CREATED: "ایجاد برچسب",
  AUTHOR_UPDATED: "ویرایش نویسنده",
  CATEGORY_UPDATED: "ویرایش دسته‌بندی",
  TAG_UPDATED: "ویرایش برچسب",
  AUTHOR_DELETED: "حذف نویسنده",
  CATEGORY_DELETED: "حذف دسته‌بندی",
  TAG_DELETED: "حذف برچسب",
  SUBSCRIPTION_PLAN_CREATED: "ایجاد طرح اشتراک",
  SUBSCRIPTION_PLAN_UPDATED: "ویرایش طرح اشتراک",
  SUBSCRIPTION_RESOURCE_ASSIGNED: "اختصاص منبع به اشتراک",
  SUBSCRIPTION_RESOURCE_REMOVED: "حذف منبع از اشتراک",
  SUBSCRIPTION_COLLECTION_ASSIGNED: "اختصاص مجموعه به اشتراک",
  SUBSCRIPTION_COLLECTION_REMOVED: "حذف مجموعه از اشتراک",
  SUBSCRIPTION_CREATED: "ایجاد اشتراک کاربر",
  SUBSCRIPTION_RENEWED: "تمدید اشتراک",
  SUBSCRIPTION_CANCELLED: "لغو اشتراک",
  SUBSCRIPTION_CANCELLED_BY_ADMIN: "لغو اشتراک توسط مدیر",
  SUBSCRIPTION_EXPIRED: "انقضای اشتراک",
  PAYMENT_CREATED: "ایجاد پرداخت",
  PAYMENT_SUCCEEDED: "پرداخت موفق",
  PAYMENT_FAILED: "پرداخت ناموفق",
  SUBSCRIPTION_ACTIVATED: "فعال‌سازی اشتراک",
  OCR_JOB_RETRIED: "تلاش مجدد پردازش OCR",
  EPUB_TEXT_EXTRACTED: "استخراج متن EPUB",
};

const normalizeList = (data) => {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.results)) return data.results;
  return [];
};

function getErrorMessage(error) {
  const data = error?.response?.data;
  if (typeof data === "string") return data;
  if (data?.detail) return data.detail;
  if (data && typeof data === "object") {
    const messages = Object.entries(data).flatMap(([key, value]) => {
      const label = key === "non_field_errors" ? "اعتبارسنجی" : key;
      return (Array.isArray(value) ? value : [value]).map(
        (item) => `${label}: ${String(item)}`
      );
    });
    if (messages.length) return messages.join(" | ");
  }
  if (error?.response?.status === 403) return "برای این عملیات دسترسی مدیریتی ندارید.";
  return error?.message || "ارتباط با سرور برقرار نشد.";
}

function formatDate(value, withTime = false) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("fa-IR", {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
  }).format(date);
}

function toIsoDateTime(value) {
  return value ? new Date(value).toISOString() : undefined;
}

function AccessControl() {
  const [activeTab, setActiveTab] = useState("groups");

  return (
    <main className="access-control-page" dir="rtl">
      <header className="access-control-header">
        <div>
          <span className="access-control-eyebrow">پنل مدیریت کتابخانه</span>
          <h1>کنترل دسترسی</h1>
          <p>گروه‌های دسترسی، مجوزهای اختصاصی و رویدادهای امنیتی سیستم را مدیریت کنید. مدیریت مجموعه منابع در بخش مستقل آن قرار دارد.</p>
        </div>
        <div className="access-control-header-mark"><ShieldCheck size={27} /></div>
      </header>

      <nav className="access-control-tabs" aria-label="بخش‌های کنترل دسترسی">
        <button type="button" className={activeTab === "groups" ? "active" : ""} onClick={() => setActiveTab("groups")}>
          <UsersRound size={17} />
          گروه‌های دسترسی
        </button>
        <button type="button" className={activeTab === "grants" ? "active" : ""} onClick={() => setActiveTab("grants")}>
          <KeyRound size={17} />
          مجوزهای دسترسی
        </button>
        <button type="button" className={activeTab === "audit" ? "active" : ""} onClick={() => setActiveTab("audit")}>
          <ScrollText size={17} />
          گزارش رویدادها
        </button>
      </nav>

      {activeTab === "groups" && <GroupsSection />}
      {activeTab === "grants" && <GrantsSection />}
      {activeTab === "audit" && <AuditSection />}
    </main>
  );
}

function GroupsSection() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [groupDialog, setGroupDialog] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [groupForm, setGroupForm] = useState({ name: "", description: "", is_active: true });
  const [memberDialog, setMemberDialog] = useState(null);
  const [memberDetails, setMemberDetails] = useState([]);
  const [memberLoading, setMemberLoading] = useState(false);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberOptions, setMemberOptions] = useState([]);
  const [memberSearchLoading, setMemberSearchLoading] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState("");
  const [memberBusyId, setMemberBusyId] = useState(null);
  const requestSequence = useRef(0);

  const loadGroups = useCallback(async () => {
    const requestId = ++requestSequence.current;
    setLoading(true);
    setError("");
    try {
      const data = await getAccessGroups();
      if (requestId !== requestSequence.current) return;
      setGroups(normalizeList(data));
    } catch (requestError) {
      if (requestId !== requestSequence.current) return;
      setError(getErrorMessage(requestError));
      setGroups([]);
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => loadGroups(), 0);
    return () => window.clearTimeout(timeout);
  }, [loadGroups, refreshKey]);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!memberDialog) return undefined;
    let mounted = true;
    const timeout = window.setTimeout(async () => {
      setMemberSearchLoading(true);
      try {
        const data = await getAdminUsers({
          page: 1,
          page_size: 100,
          ...(memberSearch.trim() ? { search: memberSearch.trim() } : {}),
        });
        if (mounted) setMemberOptions(normalizeList(data));
      } catch (requestError) {
        if (mounted) setNotice({ type: "error", text: getErrorMessage(requestError) });
      } finally {
        if (mounted) setMemberSearchLoading(false);
      }
    }, 250);
    return () => {
      mounted = false;
      window.clearTimeout(timeout);
    };
  }, [memberDialog, memberSearch]);

  const openGroupDialog = (group = null) => {
    setGroupForm(group
      ? { name: group.name || "", description: group.description || "", is_active: Boolean(group.is_active) }
      : { name: "", description: "", is_active: true }
    );
    setGroupDialog(group ? { mode: "edit", group } : { mode: "create", group: null });
  };

  const saveGroup = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: groupForm.name.trim(),
        description: groupForm.description.trim(),
        is_active: Boolean(groupForm.is_active),
      };
      if (groupDialog.mode === "create") await createAccessGroup(payload);
      else await updateAccessGroup(groupDialog.group.id, payload);
      setNotice({ type: "success", text: groupDialog.mode === "create" ? "گروه دسترسی ایجاد شد." : "گروه دسترسی به‌روزرسانی شد." });
      setGroupDialog(null);
      setRefreshKey((value) => value + 1);
    } catch (requestError) {
      setNotice({ type: "error", text: getErrorMessage(requestError) });
    } finally {
      setSaving(false);
    }
  };

  const removeGroup = async () => {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await deleteAccessGroup(deleteTarget.id);
      setNotice({ type: "success", text: "گروه و ارتباطات وابسته به آن حذف شد." });
      setDeleteTarget(null);
      setRefreshKey((value) => value + 1);
    } catch (requestError) {
      setNotice({ type: "error", text: getErrorMessage(requestError) });
      setDeleteTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const openMembers = async (group) => {
    setMemberDialog(group);
    setMemberSearch("");
    setMemberOptions([]);
    setSelectedMemberId("");
    setMemberDetails([]);
    setMemberLoading(true);
    try {
      const ids = Array.isArray(group.members) ? group.members : [];
      const details = await Promise.all(ids.map(async (id) => {
        try {
          return await getAdminUser(id);
        } catch {
          return { id, username: `#${id}`, display_name: `کاربر #${id}` };
        }
      }));
      setMemberDetails(details);
    } finally {
      setMemberLoading(false);
    }
  };

  const addMember = async () => {
    if (!memberDialog || !selectedMemberId) return;
    const selected = memberOptions.find((item) => String(item.id) === selectedMemberId);
    setMemberBusyId(selectedMemberId);
    try {
      await addAccessGroupMember(memberDialog.id, selectedMemberId);
      setMemberDialog((current) => ({
        ...current,
        members: [...new Set([...(current?.members || []), Number(selectedMemberId)])],
      }));
      setMemberDetails((current) => {
        if (current.some((item) => String(item.id) === selectedMemberId)) return current;
        return [...current, selected || { id: Number(selectedMemberId), username: `#${selectedMemberId}` }];
      });
      setSelectedMemberId("");
      setNotice({ type: "success", text: "عضویت کاربر در گروه ثبت شد." });
      setRefreshKey((value) => value + 1);
    } catch (requestError) {
      setNotice({ type: "error", text: getErrorMessage(requestError) });
    } finally {
      setMemberBusyId(null);
    }
  };

  const removeMember = async (userId) => {
    if (!memberDialog) return;
    setMemberBusyId(String(userId));
    try {
      await removeAccessGroupMember(memberDialog.id, userId);
      setMemberDialog((current) => ({
        ...current,
        members: (current?.members || []).filter((id) => String(id) !== String(userId)),
      }));
      setMemberDetails((current) => current.filter((item) => String(item.id) !== String(userId)));
      setNotice({ type: "success", text: "عضویت کاربر از گروه حذف شد." });
      setRefreshKey((value) => value + 1);
    } catch (requestError) {
      setNotice({ type: "error", text: getErrorMessage(requestError) });
    } finally {
      setMemberBusyId(null);
    }
  };

  return (
    <section className="ac-section">
      <div className="ac-section-heading">
        <div>
          <h2>گروه‌های دسترسی</h2>
          <p>گروه بسازید، وضعیت آن را مدیریت کنید و اعضای هر گروه را اضافه یا حذف کنید.</p>
        </div>
        <div className="ac-heading-actions">
          <button type="button" className="ac-secondary-button" onClick={() => setRefreshKey((value) => value + 1)} disabled={loading}>
            <RefreshCw size={16} /> به‌روزرسانی
          </button>
          <button type="button" className="ac-primary-button" onClick={() => openGroupDialog()}>
            <Plus size={17} /> گروه جدید
          </button>
        </div>
      </div>

      {notice && <Notice notice={notice} onClose={() => setNotice(null)} />}
      {error && <ErrorBanner message={error} onRetry={() => setRefreshKey((value) => value + 1)} />}

      <div className="ac-card">
        <div className="ac-table-scroll">
          <table className="ac-table">
            <thead><tr><th>نام گروه</th><th>توضیحات</th><th>اعضا</th><th>وضعیت</th><th>تاریخ ایجاد</th><th>عملیات</th></tr></thead>
            <tbody>
              {loading ? (
                <StateRow colSpan={6} text="در حال دریافت گروه‌های دسترسی..." />
              ) : groups.length === 0 ? (
                <StateRow colSpan={6} text="هنوز گروه دسترسی ایجاد نشده است." empty />
              ) : groups.map((group) => (
                <tr key={group.id}>
                  <td><strong className="ac-strong-cell">{group.name}</strong></td>
                  <td><span className="ac-description-cell">{group.description || "بدون توضیحات"}</span></td>
                  <td><span className="ac-count-pill"><Users size={14} /> {(group.members || []).length.toLocaleString("fa-IR")} عضو</span></td>
                  <td><StatusPill active={group.is_active} /></td>
                  <td>{formatDate(group.created_at)}</td>
                  <td>
                    <div className="ac-row-actions">
                      <button type="button" className="ac-icon-button members" onClick={() => openMembers(group)} title="مدیریت اعضا" aria-label={`اعضای گروه ${group.name}`}><UsersRound size={16} /></button>
                      <button type="button" className="ac-icon-button edit" onClick={() => openGroupDialog(group)} title="ویرایش گروه" aria-label={`ویرایش گروه ${group.name}`}><Edit3 size={16} /></button>
                      <button type="button" className="ac-icon-button delete" onClick={() => setDeleteTarget(group)} title="حذف گروه" aria-label={`حذف گروه ${group.name}`}><Trash2 size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {groupDialog && (
        <Modal title={groupDialog.mode === "create" ? "ایجاد گروه دسترسی" : "ویرایش گروه دسترسی"} subtitle="اطلاعات و وضعیت گروه را مشخص کنید." onClose={() => setGroupDialog(null)}>
          <form className="ac-form" onSubmit={saveGroup}>
            <label className="ac-field"><span>نام گروه <b>*</b></span><input value={groupForm.name} onChange={(event) => setGroupForm((current) => ({ ...current, name: event.target.value }))} maxLength={150} required placeholder="مثلاً پژوهشگران علوم انسانی" /></label>
            <label className="ac-field"><span>توضیحات</span><textarea value={groupForm.description} onChange={(event) => setGroupForm((current) => ({ ...current, description: event.target.value }))} rows={3} placeholder="هدف و شرایط عضویت گروه را بنویسید..." /></label>
            {groupDialog.mode === "edit" && (
              <label className="ac-field"><span>وضعیت گروه</span><select value={groupForm.is_active ? "true" : "false"} onChange={(event) => setGroupForm((current) => ({ ...current, is_active: event.target.value === "true" }))}><option value="true">فعال</option><option value="false">غیرفعال</option></select></label>
            )}
            <div className="ac-modal-actions">
              <button type="button" className="ac-cancel-button" onClick={() => setGroupDialog(null)} disabled={saving}>انصراف</button>
              <button type="submit" className="ac-primary-button" disabled={saving}>{saving ? <LoaderCircle size={16} className="ac-spin" /> : <Save size={16} />}{saving ? "در حال ذخیره..." : "ذخیره گروه"}</button>
            </div>
          </form>
        </Modal>
      )}

      {memberDialog && (
        <Modal title={`اعضای گروه ${memberDialog.name}`} subtitle="اعضای فعلی را مشاهده کنید یا کاربر جدیدی به گروه اضافه کنید." onClose={() => setMemberDialog(null)} wide>
          <div className="ac-form">
            <div className="ac-member-add-box">
              <label className="ac-field"><span>جست‌وجوی کاربر برای افزودن</span><div className="ac-input-with-icon"><Search size={16} /><input value={memberSearch} onChange={(event) => setMemberSearch(event.target.value)} placeholder="نام، نام کاربری یا ایمیل..." /></div></label>
              <div className="ac-member-add-controls">
                <select value={selectedMemberId} onChange={(event) => setSelectedMemberId(event.target.value)} aria-label="انتخاب کاربر برای افزودن">
                  <option value="">انتخاب کاربر</option>
                  {memberOptions.filter((item) => !(memberDialog.members || []).some((id) => String(id) === String(item.id))).map((item) => <option key={item.id} value={item.id}>{item.display_name || [item.first_name, item.last_name].filter(Boolean).join(" ") || item.username} — @{item.username}</option>)}
                </select>
                <button type="button" className="ac-primary-button" onClick={addMember} disabled={!selectedMemberId || Boolean(memberBusyId)}>
                  {memberBusyId ? <LoaderCircle size={16} className="ac-spin" /> : <UserPlus size={16} />}
                  افزودن عضو
                </button>
              </div>
              {memberSearchLoading && <small className="ac-inline-hint">در حال جست‌وجوی کاربران...</small>}
              {!memberSearchLoading && memberOptions.length === 0 && <small className="ac-inline-hint">کاربری با این عبارت پیدا نشد.</small>}
            </div>

            <div className="ac-members-heading"><strong>اعضای فعلی</strong><span>{memberDetails.length.toLocaleString("fa-IR")} نفر</span></div>
            {memberLoading ? (
              <div className="ac-inline-loading"><LoaderCircle size={22} className="ac-spin" /> در حال دریافت اعضا...</div>
            ) : memberDetails.length === 0 ? (
              <div className="ac-empty-inline">این گروه هنوز عضوی ندارد.</div>
            ) : (
              <div className="ac-member-list">
                {memberDetails.map((item) => (
                  <div className="ac-member-item" key={item.id}>
                    <span className="ac-member-avatar">{(item.display_name || item.username || "ک").charAt(0)}</span>
                    <div><strong>{item.display_name || [item.first_name, item.last_name].filter(Boolean).join(" ") || item.username}</strong><small dir="ltr">@{item.username}</small></div>
                    <button type="button" onClick={() => removeMember(item.id)} disabled={Boolean(memberBusyId)} title="حذف عضویت" aria-label={`حذف ${item.username} از گروه`}><UserMinus size={16} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </Modal>
      )}

      {deleteTarget && (
        <ConfirmModal
          title="حذف گروه دسترسی"
          message={`گروه «${deleteTarget.name}» حذف شود؟ با حذف گروه، عضویت‌ها و مجوزهای دسترسی وابسته به آن نیز از بین می‌روند.`}
          confirmLabel="حذف گروه"
          loading={saving}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={removeGroup}
          danger
        />
      )}
    </section>
  );
}


function GrantsSection() {
  const [currentTime, setCurrentTime] = useState(0);
  const [grants, setGrants] = useState([]);
  const [groups, setGroups] = useState([]);
  const [resources, setResources] = useState([]);
  const [collections, setCollections] = useState([]);
  const [userDirectory, setUserDirectory] = useState([]);
  const [userOptions, setUserOptions] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [filterOperation, setFilterOperation] = useState("");
  const [filterScope, setFilterScope] = useState("");
  const [grantForm, setGrantForm] = useState({
    target_type: "user",
    target_id: "",
    destination_type: "resource",
    destination_id: "",
    operation: "VIEW_METADATA",
    valid_from: "",
    valid_until: "",
  });
  const requestSequence = useRef(0);

  useEffect(() => {
    const updateTime = () => setCurrentTime(Date.now());
    const firstUpdate = window.setTimeout(updateTime, 0);
    const interval = window.setInterval(updateTime, 60_000);
    return () => {
      window.clearTimeout(firstUpdate);
      window.clearInterval(interval);
    };
  }, []);

  const loadData = useCallback(async () => {
    const requestId = ++requestSequence.current;
    setLoading(true);
    setError("");
    try {
      const [grantData, groupData, resourceData, collectionData, userData] = await Promise.all([
        getAccessGrants(),
        getAccessGroups(),
        getResources(),
        getCollections(),
        getAdminUsers({ page: 1, page_size: 100 }),
      ]);
      if (requestId !== requestSequence.current) return;
      setGrants(normalizeList(grantData));
      setGroups(normalizeList(groupData));
      setResources(normalizeList(resourceData));
      setCollections(normalizeList(collectionData));
      setUserDirectory(normalizeList(userData));
      setUserOptions(normalizeList(userData));
    } catch (requestError) {
      if (requestId !== requestSequence.current) return;
      setError(getErrorMessage(requestError));
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timeout = window.setTimeout(() => loadData(), 0);
    return () => window.clearTimeout(timeout);
  }, [loadData, refreshKey]);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!showCreate || grantForm.target_type !== "user") return undefined;
    let mounted = true;
    const timeout = window.setTimeout(async () => {
      try {
        const data = await getAdminUsers({ page: 1, page_size: 100, ...(userSearch.trim() ? { search: userSearch.trim() } : {}) });
        if (mounted) setUserOptions(normalizeList(data));
      } catch (requestError) {
        if (mounted) setNotice({ type: "error", text: getErrorMessage(requestError) });
      }
    }, 260);
    return () => {
      mounted = false;
      window.clearTimeout(timeout);
    };
  }, [showCreate, grantForm.target_type, userSearch]);

  const selectedGrantUser = useMemo(() => {
    if (grantForm.target_type !== "user" || !grantForm.target_id) return null;
    return userOptions.find((item) => String(item.id) === String(grantForm.target_id))
      || userDirectory.find((item) => String(item.id) === String(grantForm.target_id))
      || null;
  }, [grantForm.target_type, grantForm.target_id, userOptions, userDirectory]);

  const selectedGrantRole = String(selectedGrantUser?.role || "").toUpperCase();
  const availableOperations = useMemo(() => {
    if (grantForm.target_type === "group") return OPERATIONS;
    if (selectedGrantRole === "LIBRARIAN") return OPERATIONS;
    return OPERATIONS.filter((item) => item.value !== "MANAGE_RESOURCE");
  }, [grantForm.target_type, selectedGrantRole]);

  const userMap = useMemo(() => new Map(userDirectory.map((item) => [String(item.id), item])), [userDirectory]);
  const groupMap = useMemo(() => new Map(groups.map((item) => [String(item.id), item])), [groups]);
  const resourceMap = useMemo(() => new Map(resources.map((item) => [String(item.id), item])), [resources]);
  const collectionMap = useMemo(() => new Map(collections.map((item) => [String(item.id), item])), [collections]);

  const filteredGrants = useMemo(() => grants.filter((grant) => {
    const matchesOperation = !filterOperation || grant.operation === filterOperation;
    const scope = grant.user ? "user" : grant.group ? "group" : "";
    const matchesScope = !filterScope || scope === filterScope;
    return matchesOperation && matchesScope;
  }), [grants, filterOperation, filterScope]);

  const updateGrantField = (event) => {
    const { name, value } = event.target;
    setGrantForm((current) => {
      const next = { ...current, [name]: value };
      if (name === "target_type") {
        next.target_id = "";
        if (next.operation === "MANAGE_RESOURCE") next.operation = "VIEW_METADATA";
      }
      if (
        name === "target_id" &&
        next.target_type === "user" &&
        next.operation === "MANAGE_RESOURCE"
      ) {
        const selected = userOptions.find((item) => String(item.id) === String(value));
        if (String(selected?.role || "").toUpperCase() !== "LIBRARIAN") {
          next.operation = "VIEW_METADATA";
        }
      }
      if (name === "destination_type") next.destination_id = "";
      return next;
    });
    if (event.target.name === "target_type") setUserSearch("");
  };

  const saveGrant = async (event) => {
    event.preventDefault();
    if (!grantForm.target_id || !grantForm.destination_id) {
      setNotice({ type: "error", text: "گیرنده و منبع مقصد مجوز را انتخاب کنید." });
      return;
    }
    if (
      grantForm.operation === "MANAGE_RESOURCE" &&
      grantForm.target_type === "user" &&
      String(selectedGrantUser?.role || "").toUpperCase() !== "LIBRARIAN"
    ) {
      setNotice({
        type: "error",
        text: "طبق محدودیت بک‌اند، مجوز مدیریت و ویرایش منبع فقط برای کتابدار قابل اعمال است.",
      });
      return;
    }

    if (grantForm.valid_from && grantForm.valid_until && new Date(grantForm.valid_until) <= new Date(grantForm.valid_from)) {
      setNotice({ type: "error", text: "زمان پایان اعتبار باید بعد از زمان شروع باشد." });
      return;
    }

    const payload = { operation: grantForm.operation };
    payload[grantForm.target_type] = Number(grantForm.target_id);
    payload[grantForm.destination_type] = Number(grantForm.destination_id);
    if (grantForm.valid_from) payload.valid_from = toIsoDateTime(grantForm.valid_from);
    if (grantForm.valid_until) payload.valid_until = toIsoDateTime(grantForm.valid_until);

    setSaving(true);
    try {
      await createAccessGrant(payload);
      setNotice({ type: "success", text: "مجوز دسترسی با موفقیت ایجاد شد." });
      setShowCreate(false);
      setGrantForm({ target_type: "user", target_id: "", destination_type: "resource", destination_id: "", operation: "VIEW_METADATA", valid_from: "", valid_until: "" });
      setUserSearch("");
      setRefreshKey((value) => value + 1);
    } catch (requestError) {
      setNotice({ type: "error", text: getErrorMessage(requestError) });
    } finally {
      setSaving(false);
    }
  };

  const revokeGrant = async () => {
    if (!revokeTarget) return;
    setSaving(true);
    try {
      await revokeAccessGrant(revokeTarget.id);
      setNotice({ type: "success", text: "مجوز دسترسی لغو شد." });
      setRevokeTarget(null);
      setRefreshKey((value) => value + 1);
    } catch (requestError) {
      setNotice({ type: "error", text: getErrorMessage(requestError) });
      setRevokeTarget(null);
    } finally {
      setSaving(false);
    }
  };

  const grantTargetLabel = (grant) => {
    if (grant.user) {
      const item = userMap.get(String(grant.user));
      return item?.display_name || [item?.first_name, item?.last_name].filter(Boolean).join(" ") || item?.username || `کاربر #${grant.user}`;
    }
    const group = groupMap.get(String(grant.group));
    return group?.name || `گروه #${grant.group}`;
  };

  const grantDestinationLabel = (grant) => {
    if (grant.resource) return resourceMap.get(String(grant.resource))?.title || `منبع #${grant.resource}`;
    return collectionMap.get(String(grant.collection))?.name || `مجموعه #${grant.collection}`;
  };

  const grantValidity = (grant) => {
    if (!currentTime) return { label: "در حال بررسی", type: "scheduled" };
    if (grant.valid_from && currentTime < new Date(grant.valid_from).getTime()) return { label: "در انتظار شروع", type: "scheduled" };
    if (grant.valid_until && currentTime >= new Date(grant.valid_until).getTime()) return { label: "منقضی", type: "expired" };
    return { label: "فعال", type: "active" };
  };

  return (
    <section className="ac-section">
      <div className="ac-section-heading">
        <div>
          <h2>مجوزهای دسترسی</h2>
          <p>برای یک کاربر یا گروه، مجوز مشخصی روی یک منبع یا مجموعه تعریف و در صورت لزوم لغو کنید.</p>
        </div>
        <div className="ac-heading-actions">
          <button type="button" className="ac-secondary-button" onClick={() => setRefreshKey((value) => value + 1)} disabled={loading}><RefreshCw size={16} /> به‌روزرسانی</button>
          <button type="button" className="ac-primary-button" onClick={() => setShowCreate(true)}><Plus size={17} /> مجوز جدید</button>
        </div>
      </div>

      {notice && <Notice notice={notice} onClose={() => setNotice(null)} />}
      {error && <ErrorBanner message={error} onRetry={() => setRefreshKey((value) => value + 1)} />}

      <div className="ac-toolbar">
        <label><span>نوع مجوز</span><select value={filterOperation} onChange={(event) => setFilterOperation(event.target.value)}><option value="">همه عملیات</option>{OPERATIONS.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
        <label><span>گیرنده مجوز</span><select value={filterScope} onChange={(event) => setFilterScope(event.target.value)}><option value="">همه گیرنده‌ها</option><option value="user">کاربر</option><option value="group">گروه</option></select></label>
        <span className="ac-toolbar-count">{filteredGrants.length.toLocaleString("fa-IR")} مجوز</span>
      </div>

      <div className="ac-card">
        <div className="ac-table-scroll">
          <table className="ac-table ac-grants-table">
            <thead><tr><th>گیرنده</th><th>مقصد</th><th>عملیات مجاز</th><th>اعتبار از</th><th>اعتبار تا</th><th>وضعیت</th><th>عملیات</th></tr></thead>
            <tbody>
              {loading ? <StateRow colSpan={7} text="در حال دریافت مجوزهای دسترسی..." /> : filteredGrants.length === 0 ? <StateRow colSpan={7} text="مجوزی مطابق فیلترها پیدا نشد." empty /> : filteredGrants.map((grant) => {
                const validity = grantValidity(grant);
                return (
                  <tr key={grant.id}>
                    <td><span className="ac-strong-cell">{grantTargetLabel(grant)}</span><small className="ac-sub-cell">{grant.user ? "کاربر مشخص" : "گروه دسترسی"}</small></td>
                    <td><span className="ac-strong-cell">{grantDestinationLabel(grant)}</span><small className="ac-sub-cell">{grant.resource ? "منبع کتابخانه" : "مجموعه منابع"}</small></td>
                    <td><span className="ac-operation-pill">{OPERATION_LABELS[grant.operation] || grant.operation}</span></td>
                    <td>{formatDate(grant.valid_from, true)}</td>
                    <td>{grant.valid_until ? formatDate(grant.valid_until, true) : "بدون انقضا"}</td>
                    <td><span className={`ac-grant-status ${validity.type}`}><i />{validity.label}</span></td>
                    <td><button type="button" className="ac-icon-button delete" onClick={() => setRevokeTarget(grant)} title="لغو مجوز" aria-label={`لغو مجوز شماره ${grant.id}`}><Trash2 size={16} /></button></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <Modal title="ایجاد مجوز دسترسی" subtitle="دقیقاً یک گیرنده و یک مقصد برای مجوز انتخاب کنید." onClose={() => setShowCreate(false)} wide>
          <form className="ac-form" onSubmit={saveGrant}>
            <div className="ac-form-grid">
              <label className="ac-field"><span>نوع گیرنده <b>*</b></span><select name="target_type" value={grantForm.target_type} onChange={updateGrantField}><option value="user">کاربر مشخص</option><option value="group">گروه دسترسی</option></select></label>
              {grantForm.target_type === "user" ? (
                <label className="ac-field"><span>جست‌وجوی کاربر <b>*</b></span><input value={userSearch} onChange={(event) => setUserSearch(event.target.value)} placeholder="نام یا نام کاربری..." /><select name="target_id" value={grantForm.target_id} onChange={updateGrantField} required><option value="">انتخاب کاربر</option>{userOptions.map((item) => <option key={item.id} value={item.id}>{item.display_name || [item.first_name, item.last_name].filter(Boolean).join(" ") || item.username} — @{item.username}</option>)}</select></label>
              ) : (
                <label className="ac-field"><span>گروه دسترسی <b>*</b></span><select name="target_id" value={grantForm.target_id} onChange={updateGrantField} required><option value="">انتخاب گروه</option>{groups.map((item) => <option key={item.id} value={item.id}>{item.name}{item.is_active ? "" : " (غیرفعال)"}</option>)}</select></label>
              )}
            </div>
            <div className="ac-form-grid">
              <label className="ac-field"><span>نوع مقصد <b>*</b></span><select name="destination_type" value={grantForm.destination_type} onChange={updateGrantField}><option value="resource">منبع کتابخانه</option><option value="collection">مجموعه منابع</option></select></label>
              <label className="ac-field"><span>{grantForm.destination_type === "resource" ? "منبع" : "مجموعه"} <b>*</b></span><select name="destination_id" value={grantForm.destination_id} onChange={updateGrantField} required><option value="">انتخاب مقصد</option>{(grantForm.destination_type === "resource" ? resources : collections).map((item) => <option key={item.id} value={item.id}>{item.title || item.name}</option>)}</select></label>
            </div>
            <label className="ac-field"><span>عملیات مجاز <b>*</b></span><select name="operation" value={grantForm.operation} onChange={updateGrantField} required>{availableOperations.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label>
            <div className="ac-form-hint">
              {grantForm.target_type === "user" && selectedGrantRole === "LIBRARIAN"
                ? "مجوز مدیریت و ویرایش برای کتابدار قابل اعمال است؛ کتابدار برای منابعی که خودش ساخته از قبل دسترسی مدیریتی دارد. مشاهده اطلاعات و دانلود نیز بر اساس سیاست دسترسی منبع بررسی می‌شوند."
                : grantForm.target_type === "group"
                  ? "مجوز مشاهده اطلاعات و دانلود برای اعضای مجاز گروه اعمال می‌شود. مدیریت و ویرایش فقط برای اعضایی با نقش کتابدار اثر دارد."
                  : "برای کاربر عادی دو مجوز عملی وجود دارد: مشاهده اطلاعات منبع و دانلود فایل. عملکرد آن‌ها به سیاست دسترسی منبع، انتشار منبع و فعال بودن فایل وابسته است. بک‌اند مجوز مدیریت و ویرایش را برای نقش USER اجرا نمی‌کند."}
            </div>
            <div className="ac-form-grid">
              <label className="ac-field"><span>شروع اعتبار (اختیاری)</span><input type="datetime-local" name="valid_from" value={grantForm.valid_from} onChange={updateGrantField} /></label>
              <label className="ac-field"><span>پایان اعتبار (اختیاری)</span><input type="datetime-local" name="valid_until" value={grantForm.valid_until} onChange={updateGrantField} /></label>
            </div>
            <small className="ac-form-hint">در صورت خالی بودن تاریخ شروع یا پایان، محدودیتی برای همان سمت اعمال نمی‌شود. زمان پایان باید بعد از زمان شروع باشد.</small>
            <div className="ac-modal-actions"><button type="button" className="ac-cancel-button" onClick={() => setShowCreate(false)} disabled={saving}>انصراف</button><button type="submit" className="ac-primary-button" disabled={saving}>{saving ? <LoaderCircle size={16} className="ac-spin" /> : <Save size={16} />}{saving ? "در حال ثبت..." : "ثبت مجوز"}</button></div>
          </form>
        </Modal>
      )}

      {revokeTarget && (
        <ConfirmModal
          title="لغو مجوز دسترسی"
          message={`مجوز «${OPERATION_LABELS[revokeTarget.operation] || revokeTarget.operation}» از این گیرنده حذف شود؟ این عملیات دسترسی ایجادشده توسط همین مجوز را لغو می‌کند.`}
          confirmLabel="لغو مجوز"
          loading={saving}
          onCancel={() => setRevokeTarget(null)}
          onConfirm={revokeGrant}
          danger
        />
      )}
    </section>
  );
}

function AuditSection() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [form, setForm] = useState({ actor: "", action: "", target_type: "", from: "", to: "" });
  const [filters, setFilters] = useState({ actor: "", action: "", target_type: "", from: "", to: "" });
  const requestSequence = useRef(0);

  const loadLogs = useCallback(async () => {
    const requestId = ++requestSequence.current;
    setLoading(true);
    setError("");
    try {
      const params = { page };
      if (filters.actor) params.actor = filters.actor;
      if (filters.action.trim()) params.action = filters.action.trim();
      if (filters.target_type.trim()) params.target_type = filters.target_type.trim();
      if (filters.from) params.from = toIsoDateTime(filters.from);
      if (filters.to) params.to = toIsoDateTime(filters.to);
      const data = await getAuditLogs(params);
      if (requestId !== requestSequence.current) return;
      setLogs(normalizeList(data));
      setCount(Number(data?.count || 0));
      setHasNext(Boolean(data?.next));
      setHasPrevious(Boolean(data?.previous));
    } catch (requestError) {
      if (requestId !== requestSequence.current) return;
      setError(getErrorMessage(requestError));
      setLogs([]);
      setCount(0);
      setHasNext(false);
      setHasPrevious(false);
    } finally {
      if (requestId === requestSequence.current) setLoading(false);
    }
  }, [page, filters]);

  useEffect(() => {
    const timeout = window.setTimeout(() => loadLogs(), 0);
    return () => window.clearTimeout(timeout);
  }, [loadLogs]);

  const applyFilters = (event) => {
    event.preventDefault();
    if (form.actor && !/^\d+$/.test(form.actor)) {
      setError("شناسه کاربر باید عددی باشد.");
      return;
    }
    if (form.from && form.to && new Date(form.from) > new Date(form.to)) {
      setError("بازه زمانی نامعتبر است؛ تاریخ شروع نباید بعد از تاریخ پایان باشد.");
      return;
    }
    setPage(1);
    setFilters({ ...form });
  };

  const resetFilters = () => {
    const empty = { actor: "", action: "", target_type: "", from: "", to: "" };
    setForm(empty);
    setPage(1);
    setFilters(empty);
    setError("");
  };

  return (
    <section className="ac-section">
      <div className="ac-section-heading">
        <div>
          <h2>گزارش رویدادهای مدیریتی</h2>
          <p>فعالیت‌های کاربران و مدیران، تغییر نقش‌ها، مجوزها و عملیات مهم سیستم را بررسی کنید.</p>
        </div>
        <span className="ac-audit-total"><FileText size={16} /> {count.toLocaleString("fa-IR")} رویداد</span>
      </div>

      <form className="ac-audit-filters" onSubmit={applyFilters}>
        <label><span>شناسه انجام‌دهنده</span><input type="number" min="1" value={form.actor} onChange={(event) => setForm((current) => ({ ...current, actor: event.target.value }))} placeholder="مثلاً 12" /></label>
        <label><span>نوع عملیات (Action)</span><input value={form.action} onChange={(event) => setForm((current) => ({ ...current, action: event.target.value }))} placeholder="مثلاً USER_ROLE_CHANGED" dir="ltr" /></label>
        <label><span>نوع هدف (Target)</span><input value={form.target_type} onChange={(event) => setForm((current) => ({ ...current, target_type: event.target.value }))} placeholder="مثلاً User یا AccessGrant" dir="ltr" /></label>
        <label><span>از تاریخ</span><input type="datetime-local" value={form.from} onChange={(event) => setForm((current) => ({ ...current, from: event.target.value }))} /></label>
        <label><span>تا تاریخ</span><input type="datetime-local" value={form.to} onChange={(event) => setForm((current) => ({ ...current, to: event.target.value }))} /></label>
        <div className="ac-audit-filter-actions"><button type="submit" className="ac-primary-button"><Search size={16} /> اعمال فیلتر</button><button type="button" className="ac-secondary-button" onClick={resetFilters}>پاک کردن</button></div>
      </form>

      {error && <ErrorBanner message={error} onRetry={loadLogs} />}

      <div className="ac-card">
        <div className="ac-table-scroll">
          <table className="ac-table ac-audit-table">
            <thead><tr><th>رویداد</th><th>انجام‌دهنده</th><th>هدف</th><th>نتیجه</th><th>منبع ثبت</th><th>زمان</th></tr></thead>
            <tbody>
              {loading ? <StateRow colSpan={6} text="در حال دریافت گزارش رویدادها..." /> : logs.length === 0 ? <StateRow colSpan={6} text="رویدادی برای نمایش وجود ندارد." empty /> : logs.map((log) => (
                <tr key={log.id}>
                  <td><strong className="ac-strong-cell">{ACTION_LABELS[log.action] || log.action}</strong><small className="ac-sub-cell" dir="ltr">{log.action}</small></td>
                  <td>{log.actor_username || (log.actor ? `کاربر #${log.actor}` : "سیستم")}</td>
                  <td><span className="ac-strong-cell">{log.target_label || `${log.target_type} #${log.target_id}`}</span><small className="ac-sub-cell" dir="ltr">{log.target_type}{log.target_id ? ` · ${log.target_id}` : ""}</small></td>
                  <td><span className={`ac-audit-result ${String(log.result).toLowerCase()}`}>{log.result === "SUCCESS" ? "موفق" : "ناموفق"}</span></td>
                  <td><span className="ac-source-pill">{log.source === "API" ? "درخواست API" : log.source === "ADMIN" ? "پنل ادمین" : "سیستم"}</span></td>
                  <td><span className="ac-date-cell"><Clock3 size={14} />{formatDate(log.created_at, true)}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="ac-pagination">
          <span>نمایش {(count === 0 ? 0 : (page - 1) * 50 + 1).toLocaleString("fa-IR")} تا {Math.min(page * 50, count).toLocaleString("fa-IR")} از {count.toLocaleString("fa-IR")} رویداد</span>
          <div>
            <button type="button" onClick={() => setPage((value) => Math.max(1, value - 1))} disabled={!hasPrevious || loading}><ChevronRight size={16} /> قبلی</button>
            <strong>صفحه {page.toLocaleString("fa-IR")}</strong>
            <button type="button" onClick={() => setPage((value) => value + 1)} disabled={!hasNext || loading}>بعدی <ChevronLeft size={16} /></button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Notice({ notice, onClose }) {
  return (
    <div className={`ac-notice ${notice.type}`} role="status">
      {notice.type === "success" ? <CheckCircle2 size={17} /> : <AlertCircle size={17} />}
      <span>{notice.text}</span>
      <button type="button" onClick={onClose} aria-label="بستن پیام"><X size={16} /></button>
    </div>
  );
}

function ErrorBanner({ message, onRetry }) {
  return (
    <div className="ac-error-banner" role="alert">
      <AlertCircle size={17} /><span>{message}</span>
      {onRetry && <button type="button" onClick={onRetry}>تلاش مجدد</button>}
    </div>
  );
}

function StateRow({ colSpan, text, empty = false }) {
  return (
    <tr><td colSpan={colSpan} className="ac-state-cell">
      {empty ? <span className="ac-empty-state-icon"><Users size={25} /></span> : <LoaderCircle size={24} className="ac-spin" />}
      <strong>{text}</strong>
    </td></tr>
  );
}

function StatusPill({ active }) {
  return <span className={`ac-status-pill ${active ? "active" : "inactive"}`}><i />{active ? "فعال" : "غیرفعال"}</span>;
}

function Modal({ title, subtitle, onClose, wide = false, children }) {
  return (
    <div className="ac-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className={`ac-modal ${wide ? "wide" : ""}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="ac-modal-header">
          <div className="ac-modal-mark"><ShieldCheck size={20} /></div>
          <div><h3>{title}</h3><p>{subtitle}</p></div>
          <button type="button" onClick={onClose} aria-label="بستن پنجره"><X size={18} /></button>
        </header>
        {children}
      </section>
    </div>
  );
}

function ConfirmModal({ title, message, confirmLabel, loading, onCancel, onConfirm, danger = false }) {
  return (
    <div className="ac-modal-backdrop" role="presentation">
      <section className="ac-confirm-modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className={`ac-confirm-mark ${danger ? "danger" : ""}`}><AlertCircle size={24} /></div>
        <h3>{title}</h3>
        <p>{message}</p>
        <div className="ac-modal-actions"><button type="button" className="ac-cancel-button" onClick={onCancel} disabled={loading}>انصراف</button><button type="button" className={`ac-confirm-button ${danger ? "danger" : ""}`} onClick={onConfirm} disabled={loading}>{loading ? <LoaderCircle size={16} className="ac-spin" /> : <Trash2 size={16} />}{loading ? "در حال انجام..." : confirmLabel}</button></div>
      </section>
    </div>
  );
}

export default AccessControl;
