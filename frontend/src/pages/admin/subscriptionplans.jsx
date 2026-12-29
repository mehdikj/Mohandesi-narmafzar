import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Archive,
  BadgeCheck,
  BookOpen,
  Check,
  Clock3,
  FolderOpen,
  Layers3,
  LoaderCircle,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Trash2,
  X,
} from "lucide-react";

import { getResources } from "../../services/resource";
import { getCollections } from "../../services/accessControl";
import {
  assignCollectionToPlan,
  assignResourceToPlan,
  createAdminSubscriptionPlan,
  getAdminSubscriptionPlans,
  getPlanCollections,
  getPlanResources,
  removeCollectionFromPlan,
  removeResourceFromPlan,
  updateAdminSubscriptionPlan,
} from "../../services/subscriptions";
import {
  formatAmount,
  formatDuration,
  getErrorMessage,
  fetchAllPages,
} from "../subscriptions/subscriptionUtils";

import "./subscriptionplans.css";

const OPERATIONS = [
  { value: "VIEW_METADATA", label: "مشاهده اطلاعات منبع" },
  { value: "DOWNLOAD", label: "دریافت فایل" },
];

const emptyPlan = {
  name: "",
  description: "",
  duration_days: "30",
  price: "",
  is_active: true,
};


function SubscriptionPlansAdmin() {
  const [plans, setPlans] = useState([]);
  const [resources, setResources] = useState([]);
  const [collections, setCollections] = useState([]);
  const [resourceMappings, setResourceMappings] = useState([]);
  const [collectionMappings, setCollectionMappings] = useState([]);
  const [selectedPlanId, setSelectedPlanId] = useState("");
  const [activeTab, setActiveTab] = useState("plans");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);
  const [planDialog, setPlanDialog] = useState(null);
  const [planForm, setPlanForm] = useState(emptyPlan);
  const [dialogError, setDialogError] = useState("");
  const [resourceForm, setResourceForm] = useState({ resource: "", operation: "DOWNLOAD" });
  const [collectionForm, setCollectionForm] = useState({ collection: "", operation: "DOWNLOAD" });
  const [resourceSearch, setResourceSearch] = useState("");
  const [collectionSearch, setCollectionSearch] = useState("");
  const [removing, setRemoving] = useState("");
  const [confirmToggle, setConfirmToggle] = useState(null);
  const [mappingRemoveTarget, setMappingRemoveTarget] = useState(null);
  const mappingRequestRef = useRef(0);

  const selectedPlan = useMemo(
    () => plans.find((plan) => String(plan.id) === String(selectedPlanId)) || null,
    [plans, selectedPlanId]
  );

  const eligibleResources = useMemo(() => resources.filter((resource) =>
    String(resource.status || "").toUpperCase() === "PUBLISHED" &&
    (!resource.access_policy || String(resource.access_policy).toUpperCase() === "SUBSCRIPTION_LIMITED")
  ), [resources]);

  const eligibleCollections = useMemo(() => collections.filter((collection) =>
    collection.is_active !== false &&
    String(collection.access_policy || "").toUpperCase() === "SUBSCRIPTION_LIMITED"
  ), [collections]);

  const availableResources = useMemo(() => {
    const assigned = new Set(resourceMappings
      .filter((item) => item.operation === resourceForm.operation)
      .map((item) => String(item.resource)));
    const query = resourceSearch.trim().toLocaleLowerCase();
    return eligibleResources.filter((resource) =>
      !assigned.has(String(resource.id)) &&
      String(resource.title || "").toLocaleLowerCase().includes(query)
    );
  }, [eligibleResources, resourceMappings, resourceSearch, resourceForm.operation]);

  const availableCollections = useMemo(() => {
    const assigned = new Set(collectionMappings
      .filter((item) => item.operation === collectionForm.operation)
      .map((item) => String(item.collection)));
    const query = collectionSearch.trim().toLocaleLowerCase();
    return eligibleCollections.filter((collection) =>
      !assigned.has(String(collection.id)) &&
      String(collection.name || "").toLocaleLowerCase().includes(query)
    );
  }, [eligibleCollections, collectionMappings, collectionSearch, collectionForm.operation]);

  const loadData = useCallback(async (refresh = false) => {
    refresh ? setRefreshing(true) : setLoading(true);
    setError("");
    try {
      const [planData, resourceData, collectionData] = await Promise.all([
        fetchAllPages(getAdminSubscriptionPlans),
        fetchAllPages(getResources),
        fetchAllPages(getCollections),
      ]);
      const nextPlans = planData;
      setPlans(nextPlans);
      setResources(resourceData);
      setCollections(collectionData);
      setSelectedPlanId((current) => {
        if (nextPlans.some((plan) => String(plan.id) === String(current))) return current;
        return nextPlans[0] ? String(nextPlans[0].id) : "";
      });
    } catch (requestError) {
      setError(getErrorMessage(requestError, "دریافت اطلاعات مدیریت طرح‌ها انجام نشد."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const loadMappings = useCallback(async (planId) => {
    const requestId = ++mappingRequestRef.current;
    if (!planId) {
      setResourceMappings([]);
      setCollectionMappings([]);
      return;
    }
    try {
      const [resourceData, collectionData] = await Promise.all([
        fetchAllPages((params) => getPlanResources(planId, params)),
        fetchAllPages((params) => getPlanCollections(planId, params)),
      ]);
      if (requestId !== mappingRequestRef.current) return;
      setResourceMappings(resourceData);
      setCollectionMappings(collectionData);
    } catch (requestError) {
      if (requestId === mappingRequestRef.current) {
        setNotice({ type: "error", text: getErrorMessage(requestError, "دریافت دسترسی‌های این طرح ممکن نشد.") });
      }
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => loadData(), 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadMappings(selectedPlanId), 0);
    return () => window.clearTimeout(timer);
  }, [selectedPlanId, loadMappings]);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(null), 5200);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!planDialog && !confirmToggle && !mappingRemoveTarget) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onEscape = (event) => {
      if (event.key === "Escape" && !saving && !removing) {
        setPlanDialog(null);
        setConfirmToggle(null);
        setMappingRemoveTarget(null);
      }
    };
    window.addEventListener("keydown", onEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onEscape);
    };
  }, [planDialog, confirmToggle, mappingRemoveTarget, saving, removing]);

  const openCreatePlan = () => {
    setPlanForm(emptyPlan);
    setDialogError("");
    setPlanDialog({ mode: "create" });
  };

  const openEditPlan = (plan) => {
    setPlanForm({
      name: plan.name || "",
      description: plan.description || "",
      duration_days: String(plan.duration_days ?? 30),
      price: String(plan.price ?? 0),
      is_active: plan.is_active !== false,
    });
    setDialogError("");
    setPlanDialog({ mode: "edit", plan });
  };

  const savePlan = async (event) => {
    event.preventDefault();
    setSaving(true);
    setDialogError("");
    const payload = {
      name: planForm.name.trim(),
      description: planForm.description.trim(),
      duration_days: Number(planForm.duration_days),
      price: Number(planForm.price),
      is_active: Boolean(planForm.is_active),
    };
    if (!payload.name || !Number.isSafeInteger(payload.duration_days) || payload.duration_days < 1 || !Number.isSafeInteger(payload.price) || payload.price < 0) {
      setDialogError("نام، مدت حداقل یک روز و مبلغ صحیح و غیرمنفی را وارد کنید.");
      setSaving(false);
      return;
    }
    try {
      if (planDialog.mode === "create") {
        const created = await createAdminSubscriptionPlan(payload);
        setNotice({ type: "success", text: "طرح اشتراک با موفقیت ایجاد شد." });
        await loadData(true);
        if (created?.id) setSelectedPlanId(String(created.id));
      } else {
        await updateAdminSubscriptionPlan(planDialog.plan.id, payload);
        setNotice({ type: "success", text: "تغییرات طرح ذخیره شد." });
        await loadData(true);
      }
      setPlanDialog(null);
    } catch (requestError) {
      setDialogError(getErrorMessage(requestError, "ذخیره طرح انجام نشد."));
    } finally {
      setSaving(false);
    }
  };

  const togglePlanStatus = async () => {
    if (!confirmToggle) return;
    const target = confirmToggle;
    setSaving(true);
    try {
      await updateAdminSubscriptionPlan(target.id, { is_active: !target.is_active });
      setNotice({ type: "success", text: target.is_active ? "طرح غیرفعال شد؛ سوابق قبلی حفظ می‌شوند." : "طرح دوباره فعال شد." });
      setConfirmToggle(null);
      await loadData(true);
    } catch (requestError) {
      setNotice({ type: "error", text: getErrorMessage(requestError, "تغییر وضعیت طرح انجام نشد.") });
    } finally {
      setSaving(false);
    }
  };

  const submitResourceMapping = async (event) => {
    event.preventDefault();
    if (!selectedPlanId || !resourceForm.resource) return;
    setSaving(true);
    setError("");
    try {
      await assignResourceToPlan({
        plan: Number(selectedPlanId),
        resource: Number(resourceForm.resource),
        operation: resourceForm.operation,
      });
      setResourceForm({ resource: "", operation: "DOWNLOAD" });
      setResourceSearch("");
      await loadMappings(selectedPlanId);
      setNotice({ type: "success", text: "دسترسی منبع به این طرح اضافه شد." });
    } catch (requestError) {
      setNotice({ type: "error", text: getErrorMessage(requestError, "افزودن منبع انجام نشد.") });
    } finally {
      setSaving(false);
    }
  };

  const submitCollectionMapping = async (event) => {
    event.preventDefault();
    if (!selectedPlanId || !collectionForm.collection) return;
    setSaving(true);
    try {
      await assignCollectionToPlan({
        plan: Number(selectedPlanId),
        collection: Number(collectionForm.collection),
        operation: collectionForm.operation,
      });
      setCollectionForm({ collection: "", operation: "DOWNLOAD" });
      setCollectionSearch("");
      await loadMappings(selectedPlanId);
      setNotice({ type: "success", text: "مجموعه به طرح اشتراک متصل شد." });
    } catch (requestError) {
      setNotice({ type: "error", text: getErrorMessage(requestError, "افزودن مجموعه انجام نشد.") });
    } finally {
      setSaving(false);
    }
  };

  const removeMapping = (kind, mapping) => {
    const label = kind === "resource"
      ? mapping.resource_title || `منبع ${mapping.resource}`
      : mapping.collection_name || `مجموعه ${mapping.collection}`;
    setMappingRemoveTarget({ kind, mapping, label });
  };

  const confirmRemoveMapping = async () => {
    if (!mappingRemoveTarget || removing) return;
    const { kind, mapping } = mappingRemoveTarget;
    const key = `${kind}-${mapping.id}`;
    setRemoving(key);
    try {
      if (kind === "resource") await removeResourceFromPlan(mapping.id);
      else await removeCollectionFromPlan(mapping.id);
      setMappingRemoveTarget(null);
      await loadMappings(selectedPlanId);
      setNotice({ type: "success", text: "دسترسی از طرح حذف شد." });
    } catch (requestError) {
      setNotice({ type: "error", text: getErrorMessage(requestError, "حذف دسترسی انجام نشد.") });
    } finally {
      setRemoving("");
    }
  };

  const refreshAll = async () => {
    await loadData(true);
    await loadMappings(selectedPlanId);
  };

  const activeCount = plans.filter((plan) => plan.is_active !== false).length;
  const inactiveCount = plans.length - activeCount;

  if (loading) {
    return <main className="subscription-admin-page"><div className="subscription-admin-loading"><LoaderCircle className="subscription-spin" size={28} /><span>در حال دریافت اطلاعات اشتراک‌ها...</span></div></main>;
  }

  return (
    <main className="subscription-admin-page">
      <section className="subscription-admin-hero">
        <div className="subscription-admin-hero-copy">
          <span className="subscription-admin-eyebrow"><Sparkles size={14} /> پنل مدیریت اشتراک</span>
          <h1>طرح‌ها و دسترسی‌های اشتراک</h1>
          <p>مدیریت پلن‌ها و تعیین منابع و مجموعه‌هایی که هر طرح مجاز به دسترسی به آن‌هاست.</p>
          <div className="subscription-admin-hero-meta"><span><ShieldCheck size={15} /> دسترسی ویژه مدیر کل</span><span><BadgeCheck size={15} /> تغییرات مستقیماً در سرور ذخیره می‌شوند</span></div>
        </div>
        <div className="subscription-admin-hero-art" aria-hidden="true"><div className="subscription-admin-art-orbit orbit-one" /><div className="subscription-admin-art-orbit orbit-two" /><div className="subscription-admin-art-icon"><Layers3 size={43} /></div><span className="art-spark spark-one">✦</span><span className="art-spark spark-two">✧</span><span className="art-spark spark-three">✦</span></div>
      </section>

      {notice && <div className={`subscription-admin-toast ${notice.type}`} role="status"><span>{notice.type === "success" ? <Check size={17} /> : <AlertCircle size={17} />}</span>{notice.text}<button type="button" onClick={() => setNotice(null)} aria-label="بستن پیام"><X size={16} /></button></div>}
      {error && <div className="subscription-admin-error"><AlertCircle size={18} /><span>{error}</span><button type="button" onClick={() => loadData(true)}>تلاش دوباره</button></div>}

      <section className="subscription-admin-stats">
        <article className="subscription-admin-stat"><span className="stat-icon violet"><Layers3 size={21} /></span><div><small>مجموع طرح‌ها</small><strong>{new Intl.NumberFormat("fa-IR").format(plans.length)}</strong></div></article>
        <article className="subscription-admin-stat"><span className="stat-icon green"><BadgeCheck size={21} /></span><div><small>طرح‌های فعال</small><strong>{new Intl.NumberFormat("fa-IR").format(activeCount)}</strong></div></article>
        <article className="subscription-admin-stat"><span className="stat-icon amber"><Archive size={21} /></span><div><small>طرح‌های غیرفعال</small><strong>{new Intl.NumberFormat("fa-IR").format(inactiveCount)}</strong></div></article>
        <article className="subscription-admin-stat"><span className="stat-icon blue"><BookOpen size={21} /></span><div><small>منابع قابل تخصیص</small><strong>{new Intl.NumberFormat("fa-IR").format(eligibleResources.length)}</strong></div></article>
      </section>

      <section className="subscription-admin-workspace">
        <div className="subscription-admin-panel-head">
          <div><span className="subscription-admin-section-kicker">فضای کاری</span><h2>مدیریت طرح‌ها</h2><p>برای تنظیم منابع یا مجموعه‌های مجاز، ابتدا یک طرح را انتخاب کن.</p></div>
          <div className="subscription-admin-head-actions"><button type="button" className="subscription-admin-ghost-button" onClick={refreshAll} disabled={refreshing}>{refreshing ? <LoaderCircle size={16} className="subscription-spin" /> : <RefreshCw size={16} />} به‌روزرسانی</button><button type="button" className="subscription-admin-primary-button" onClick={openCreatePlan}><Plus size={17} /> طرح جدید</button></div>
        </div>

        <div className="subscription-admin-plan-grid">
          {plans.length === 0 ? <div className="subscription-admin-empty"><Layers3 size={28} /><strong>هنوز طرحی ساخته نشده است</strong><span>با ایجاد اولین طرح، مدیریت دسترسی‌های اشتراکی را شروع کن.</span><button type="button" onClick={openCreatePlan}><Plus size={16} /> ایجاد اولین طرح</button></div> : plans.map((plan) => {
            const selected = String(plan.id) === String(selectedPlanId);
            return (
              <article className={`subscription-admin-plan-card ${selected ? "selected" : ""} ${plan.is_active === false ? "inactive" : ""}`} key={plan.id}>
                <button type="button" className="subscription-admin-plan-select" onClick={() => setSelectedPlanId(String(plan.id))} aria-pressed={selected}>
                  <span className="subscription-admin-plan-icon"><Layers3 size={20} /></span><span className={`subscription-admin-plan-state ${plan.is_active === false ? "off" : "on"}`}>{plan.is_active === false ? "غیرفعال" : "فعال"}</span>
                  <strong>{plan.name}</strong><span className="subscription-admin-plan-description">{plan.description || "بدون توضیحات"}</span>
                  <span className="subscription-admin-plan-price"><b>{formatAmount(plan.price)}</b><small>مبلغ ثبت‌شده</small></span>
                  <span className="subscription-admin-plan-duration"><Clock3 size={14} /> {formatDuration(plan.duration_days)}</span>
                  {selected && <span className="subscription-admin-selected-check"><Check size={15} /></span>}
                </button>
                <div className="subscription-admin-plan-actions"><button type="button" onClick={() => openEditPlan(plan)}><Pencil size={14} /> ویرایش</button><button type="button" className={plan.is_active === false ? "reactivate" : "deactivate"} onClick={() => setConfirmToggle(plan)}>{plan.is_active === false ? <ToggleLeft size={16} /> : <ToggleRight size={16} />}{plan.is_active === false ? "فعال‌سازی" : "غیرفعال‌سازی"}</button></div>
              </article>
            );
          })}
        </div>
      </section>

      {selectedPlan && (
        <section className="subscription-admin-access-panel">
          <div className="subscription-admin-access-heading"><div><span className="subscription-admin-section-kicker">تنظیم دسترسی طرح</span><h2>{selectedPlan.name}</h2><p>دسترسی‌های اشتراک فقط برای منابع منتشرشده یا مجموعه‌های فعال با سیاست «محدود به اشتراک» معتبر است.</p></div><div className="subscription-admin-access-summary"><span><BookOpen size={16} /> {new Intl.NumberFormat("fa-IR").format(resourceMappings.length)} منبع</span><span><FolderOpen size={16} /> {new Intl.NumberFormat("fa-IR").format(collectionMappings.length)} مجموعه</span></div></div>
          <div className="subscription-admin-tabs" role="tablist" aria-label="نوع دسترسی"><button type="button" role="tab" aria-selected={activeTab === "plans"} className={activeTab === "plans" ? "active" : ""} onClick={() => setActiveTab("plans")}><BookOpen size={17} /> منابع مستقیم <span>{resourceMappings.length}</span></button><button type="button" role="tab" aria-selected={activeTab === "collections"} className={activeTab === "collections" ? "active" : ""} onClick={() => setActiveTab("collections")}><FolderOpen size={17} /> مجموعه‌ها <span>{collectionMappings.length}</span></button></div>

          {activeTab === "plans" ? (
            <div className="subscription-admin-mapping-content">
              <form className="subscription-admin-assignment-form" onSubmit={submitResourceMapping}>
                <div className="subscription-admin-form-intro"><span className="assignment-icon resource"><BookOpen size={20} /></span><div><strong>افزودن منبع به طرح</strong><small>فقط منابع منتشرشده با سیاست دسترسی Subscription Limited نمایش داده می‌شوند.</small></div></div>
                <div className="subscription-admin-assignment-fields"><label className="subscription-admin-field"><span>انتخاب منبع</span><select value={resourceForm.resource} onChange={(event) => setResourceForm((current) => ({ ...current, resource: event.target.value }))} required><option value="">یک منبع انتخاب کنید</option>{availableResources.map((resource) => <option value={resource.id} key={resource.id}>{resource.title}{!resource.access_policy ? " — سیاست مؤثر بررسی می‌شود" : ""}</option>)}</select></label><label className="subscription-admin-field"><span>نوع مجوز</span><select value={resourceForm.operation} onChange={(event) => setResourceForm((current) => ({ ...current, operation: event.target.value }))}>{OPERATIONS.map((operation) => <option key={operation.value} value={operation.value}>{operation.label}</option>)}</select></label><button type="submit" className="subscription-admin-primary-button" disabled={saving || !resourceForm.resource}><Plus size={16} /> افزودن</button></div>
                <label className="subscription-admin-search-field"><BookOpen size={16} /><input value={resourceSearch} onChange={(event) => setResourceSearch(event.target.value)} placeholder="جست‌وجوی منبع در فهرست..." /></label>
                {eligibleResources.length === 0 && <p className="subscription-admin-inline-hint">منبع قابل تخصیصی یافت نشد. ابتدا یک منبع را منتشر و سیاست دسترسی آن را «محدود به اشتراک» تنظیم کن.</p>}
              </form>
              <div className="subscription-admin-mapping-list"><div className="subscription-admin-list-title"><strong>منابع متصل به طرح</strong><span>{resourceMappings.length} مورد</span></div>{resourceMappings.length === 0 ? <div className="subscription-admin-list-empty"><BookOpen size={22} /><span>هنوز منبعی به این طرح اختصاص داده نشده است.</span></div> : resourceMappings.map((mapping) => <article className="subscription-admin-mapping-row" key={mapping.id}><span className="mapping-row-icon"><BookOpen size={17} /></span><div className="mapping-row-main"><strong>{mapping.resource_title || `منبع شماره ${mapping.resource}`}</strong><small>شناسه منبع: {mapping.resource}</small></div><span className="mapping-operation">{OPERATIONS.find((item) => item.value === mapping.operation)?.label || mapping.operation}</span><button type="button" className="mapping-remove-button" onClick={() => removeMapping("resource", mapping)} disabled={removing === `resource-${mapping.id}`} aria-label="حذف دسترسی منبع">{removing === `resource-${mapping.id}` ? <LoaderCircle className="subscription-spin" size={16} /> : <Trash2 size={16} />}</button></article>)}</div>
            </div>
          ) : (
            <div className="subscription-admin-mapping-content">
              <form className="subscription-admin-assignment-form" onSubmit={submitCollectionMapping}>
                <div className="subscription-admin-form-intro"><span className="assignment-icon collection"><FolderOpen size={20} /></span><div><strong>افزودن مجموعه به طرح</strong><small>مجموعه باید فعال باشد و سیاست دسترسی آن «محدود به اشتراک» باشد.</small></div></div>
                <div className="subscription-admin-assignment-fields"><label className="subscription-admin-field"><span>انتخاب مجموعه</span><select value={collectionForm.collection} onChange={(event) => setCollectionForm((current) => ({ ...current, collection: event.target.value }))} required><option value="">یک مجموعه انتخاب کنید</option>{availableCollections.map((collection) => <option value={collection.id} key={collection.id}>{collection.name}</option>)}</select></label><label className="subscription-admin-field"><span>نوع مجوز</span><select value={collectionForm.operation} onChange={(event) => setCollectionForm((current) => ({ ...current, operation: event.target.value }))}>{OPERATIONS.map((operation) => <option key={operation.value} value={operation.value}>{operation.label}</option>)}</select></label><button type="submit" className="subscription-admin-primary-button" disabled={saving || !collectionForm.collection}><Plus size={16} /> افزودن</button></div>
                <label className="subscription-admin-search-field"><FolderOpen size={16} /><input value={collectionSearch} onChange={(event) => setCollectionSearch(event.target.value)} placeholder="جست‌وجوی مجموعه در فهرست..." /></label>
                {eligibleCollections.length === 0 && <p className="subscription-admin-inline-hint">مجموعه قابل تخصیصی یافت نشد. یک مجموعه فعال با سیاست «محدود به اشتراک» ایجاد یا تنظیم کن.</p>}
              </form>
              <div className="subscription-admin-mapping-list"><div className="subscription-admin-list-title"><strong>مجموعه‌های متصل به طرح</strong><span>{collectionMappings.length} مورد</span></div>{collectionMappings.length === 0 ? <div className="subscription-admin-list-empty"><FolderOpen size={22} /><span>هنوز مجموعه‌ای به این طرح اختصاص داده نشده است.</span></div> : collectionMappings.map((mapping) => <article className="subscription-admin-mapping-row" key={mapping.id}><span className="mapping-row-icon collection"><FolderOpen size={17} /></span><div className="mapping-row-main"><strong>{mapping.collection_name || `مجموعه شماره ${mapping.collection}`}</strong><small>شناسه مجموعه: {mapping.collection}</small></div><span className="mapping-operation">{OPERATIONS.find((item) => item.value === mapping.operation)?.label || mapping.operation}</span><button type="button" className="mapping-remove-button" onClick={() => removeMapping("collection", mapping)} disabled={removing === `collection-${mapping.id}`} aria-label="حذف دسترسی مجموعه">{removing === `collection-${mapping.id}` ? <LoaderCircle className="subscription-spin" size={16} /> : <Trash2 size={16} />}</button></article>)}</div>
            </div>
          )}
        </section>
      )}

      <footer className="subscription-admin-footnote"><ShieldCheck size={15} /><span>مدیریت اشتراک مجوز مدیریتی ایجاد نمی‌کند؛ دسترسی مدیریتی منابع فقط از مسیر نقش‌ها و مجوزهای مستقل سامانه تعیین می‌شود.</span></footer>

      {planDialog && <div className="subscription-admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setPlanDialog(null); }}><section className="subscription-admin-modal" role="dialog" aria-modal="true" aria-labelledby="subscription-plan-modal-title"><header><div><span className="modal-icon"><Layers3 size={20} /></span><div><h2 id="subscription-plan-modal-title">{planDialog.mode === "create" ? "ایجاد طرح اشتراک" : "ویرایش طرح اشتراک"}</h2><p>اطلاعات طرح در API اشتراک ذخیره می‌شود.</p></div></div><button type="button" aria-label="بستن" onClick={() => setPlanDialog(null)} disabled={saving}><X size={18} /></button></header><form onSubmit={savePlan}><label className="subscription-admin-field"><span>نام طرح</span><input value={planForm.name} onChange={(event) => setPlanForm((current) => ({ ...current, name: event.target.value }))} maxLength={120} required placeholder="مثلاً اشتراک ویژه" /></label><label className="subscription-admin-field"><span>توضیحات</span><textarea value={planForm.description} onChange={(event) => setPlanForm((current) => ({ ...current, description: event.target.value }))} rows={3} placeholder="توضیح کوتاهی درباره امکانات این طرح" /></label><div className="subscription-admin-modal-grid"><label className="subscription-admin-field"><span>مدت اعتبار (روز)</span><input type="number" min="1" step="1" value={planForm.duration_days} onChange={(event) => setPlanForm((current) => ({ ...current, duration_days: event.target.value }))} required /></label><label className="subscription-admin-field"><span>مبلغ</span><input type="number" min="0" step="1" value={planForm.price} onChange={(event) => setPlanForm((current) => ({ ...current, price: event.target.value }))} required /></label></div><label className="subscription-admin-switch-field"><span><strong>وضعیت فعال</strong><small>طرح‌های غیرفعال در فهرست عمومی نمایش داده نمی‌شوند.</small></span><input type="checkbox" checked={planForm.is_active} onChange={(event) => setPlanForm((current) => ({ ...current, is_active: event.target.checked }))} /><span className="switch-visual"><Check size={13} /></span></label>{dialogError && <div className="subscription-admin-inline-error"><AlertCircle size={16} />{dialogError}</div>}<div className="subscription-admin-modal-actions"><button type="button" className="subscription-admin-ghost-button" onClick={() => setPlanDialog(null)} disabled={saving}>انصراف</button><button type="submit" className="subscription-admin-primary-button" disabled={saving}>{saving ? <LoaderCircle className="subscription-spin" size={16} /> : <Save size={16} />} ذخیره طرح</button></div></form></section></div>}

      {confirmToggle && <div className="subscription-admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) setConfirmToggle(null); }}><section className="subscription-admin-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="subscription-toggle-title"><span className="confirm-modal-icon"><AlertCircle size={24} /></span><h2 id="subscription-toggle-title">{confirmToggle.is_active === false ? "فعال‌سازی طرح" : "غیرفعال‌سازی طرح"}</h2><p>{confirmToggle.is_active === false ? `طرح «${confirmToggle.name}» دوباره در فهرست عمومی نمایش داده شود؟` : `طرح «${confirmToggle.name}» غیرفعال شود؟ اشتراک‌ها و پرداخت‌های قبلی حذف نخواهند شد.`}</p><div className="subscription-admin-modal-actions"><button type="button" className="subscription-admin-ghost-button" onClick={() => setConfirmToggle(null)} disabled={saving}>انصراف</button><button type="button" className="subscription-admin-primary-button" onClick={togglePlanStatus} disabled={saving}>{saving ? <LoaderCircle size={16} className="subscription-spin" /> : <Check size={16} />} تأیید</button></div></section></div>}
      {mappingRemoveTarget && <div className="subscription-admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !removing) setMappingRemoveTarget(null); }}><section className="subscription-admin-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="subscription-mapping-remove-title"><span className="confirm-modal-icon"><Trash2 size={23} /></span><h2 id="subscription-mapping-remove-title">حذف دسترسی از طرح</h2><p>دسترسی «{mappingRemoveTarget.label}» از طرح «{selectedPlan?.name || "انتخاب‌شده"}» برداشته شود؟ این کار فقط اتصال همین مجوز را حذف می‌کند و خود منبع یا مجموعه باقی می‌ماند.</p><div className="subscription-admin-modal-actions"><button type="button" className="subscription-admin-ghost-button" onClick={() => setMappingRemoveTarget(null)} disabled={Boolean(removing)}>انصراف</button><button type="button" className="subscription-admin-primary-button danger-action" onClick={confirmRemoveMapping} disabled={Boolean(removing)}>{removing ? <LoaderCircle size={16} className="subscription-spin" /> : <Trash2 size={16} />} حذف دسترسی</button></div></section></div>}
    </main>
  );
}

export default SubscriptionPlansAdmin;
