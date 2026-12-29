import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  CreditCard,
  FileText,
  History,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  TicketCheck,
  WalletCards,
  X,
  XCircle,
} from "lucide-react";

import {
  cancelMySubscription,
  getMySubscriptions,
} from "../../services/subscriptions";
import { getMyPayments, getPaymentByAuthority } from "../../services/payments";
import {
  formatAmount,
  formatDate,
  formatDuration,
  getErrorMessage,
  getPaymentStatus,
  getSubscriptionStatus,
  fetchAllPages,
} from "./subscriptionUtils";

import "./planlist.css";
import "./mysubscriptions.css";

function MySubscriptions() {
  const [subscriptions, setSubscriptions] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [subscriptionError, setSubscriptionError] = useState("");
  const [paymentError, setPaymentError] = useState("");
  const [notice, setNotice] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [paymentDetail, setPaymentDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadData = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setSubscriptionError("");
    setPaymentError("");

    const [subscriptionResult, paymentResult] = await Promise.allSettled([
      fetchAllPages(getMySubscriptions),
      fetchAllPages(getMyPayments),
    ]);

    if (subscriptionResult.status === "fulfilled") {
      setSubscriptions(subscriptionResult.value);
    } else {
      setSubscriptions([]);
      setSubscriptionError(getErrorMessage(subscriptionResult.reason, "دریافت اشتراک‌های شما ناموفق بود."));
    }

    if (paymentResult.status === "fulfilled") {
      setPayments(paymentResult.value);
    } else {
      setPayments([]);
      setPaymentError(getErrorMessage(paymentResult.reason, "دریافت سوابق پرداخت ناموفق بود."));
    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => loadData(), 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(null), 4600);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!cancelTarget && !paymentDetail) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !cancelling && !detailLoading) {
        setCancelTarget(null);
        setPaymentDetail(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [cancelTarget, paymentDetail, cancelling, detailLoading]);

  const activeSubscription = useMemo(
    () => subscriptions.find((item) => item.is_valid) || subscriptions.find((item) => item.status === "ACTIVE") || null,
    [subscriptions]
  );
  const validCount = useMemo(() => subscriptions.filter((item) => item.is_valid).length, [subscriptions]);
  const successfulPayments = useMemo(() => payments.filter((item) => item.status === "SUCCESS").length, [payments]);

  const handleCancel = async () => {
    if (!cancelTarget || cancelling) return;
    setCancelling(true);
    try {
      const updated = await cancelMySubscription(cancelTarget.id);
      setSubscriptions((current) => current.map((item) => item.id === updated.id ? updated : item));
      setNotice({ type: "success", message: "اشتراک با موفقیت لغو شد." });
      setCancelTarget(null);
    } catch (error) {
      setNotice({ type: "error", message: getErrorMessage(error, "لغو اشتراک انجام نشد.") });
    } finally {
      setCancelling(false);
    }
  };

  const openPaymentDetail = async (payment) => {
    if (!payment?.authority || detailLoading) return;
    setDetailLoading(true);
    setPaymentDetail({ loading: true, payment });
    try {
      const detail = await getPaymentByAuthority(payment.authority);
      setPaymentDetail({ loading: false, payment: detail });
    } catch (error) {
      setPaymentDetail({ loading: false, payment, error: getErrorMessage(error, "جزئیات پرداخت دریافت نشد.") });
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <main className="subscription-page my-subscriptions-page">
      <section className="my-subscriptions-heading">
        <div>
          <span className="subscription-section-kicker"><TicketCheck size={14} /> پنل عضویت شما</span>
          <h1>اشتراک‌ها و پرداخت‌های من</h1>
          <p>وضعیت دسترسی، زمان اعتبار و سوابق تراکنش‌های حساب خودت را یک‌جا ببین.</p>
        </div>
        <div className="my-subscriptions-heading-actions">
          <Link to="/subscription-plans" className="subscription-primary-button">مشاهده طرح‌ها <ArrowLeft size={16} /></Link>
          <button type="button" className="subscription-icon-button" onClick={() => loadData(true)} disabled={refreshing} aria-label="به‌روزرسانی اطلاعات" title="به‌روزرسانی اطلاعات"><RefreshCw size={17} className={refreshing ? "subscription-spin" : ""} /></button>
        </div>
      </section>

      {notice && <div className={`subscription-notice ${notice.type === "error" ? "is-error" : "is-success"}`} role="status"><AlertCircle size={17} /><span>{notice.message}</span><button type="button" onClick={() => setNotice(null)} aria-label="بستن پیام"><X size={15} /></button></div>}

      {loading ? (
        <div className="subscription-state"><LoaderCircle size={30} className="subscription-spin" /><strong>در حال دریافت اطلاعات اشتراک</strong><span>سوابق عضویت و پرداخت حساب شما در حال بارگذاری است.</span></div>
      ) : (
        <>
          <section className="my-subscriptions-overview">
            <article className="my-subscription-overview-card overview-primary"><span className="my-overview-icon"><ShieldCheck size={20} /></span><div><strong>{new Intl.NumberFormat("fa-IR").format(validCount)}</strong><small>اشتراک معتبر</small></div><i>وضعیت فعلی</i></article>
            <article className="my-subscription-overview-card"><span className="my-overview-icon"><History size={20} /></span><div><strong>{new Intl.NumberFormat("fa-IR").format(subscriptions.length)}</strong><small>سابقه عضویت</small></div></article>
            <article className="my-subscription-overview-card"><span className="my-overview-icon"><CreditCard size={20} /></span><div><strong>{new Intl.NumberFormat("fa-IR").format(payments.length)}</strong><small>پرداخت ثبت‌شده</small></div></article>
            <article className="my-subscription-overview-card"><span className="my-overview-icon"><BadgeCheck size={20} /></span><div><strong>{new Intl.NumberFormat("fa-IR").format(successfulPayments)}</strong><small>پرداخت موفق</small></div></article>
          </section>

          <section className="my-subscriptions-current-panel">
            <div className="my-subscriptions-panel-heading"><div><span className="subscription-section-kicker">عضویت شما</span><h2>وضعیت اشتراک فعلی</h2></div><span className="my-subscriptions-panel-mark"><ShieldCheck size={16} /> همگام با سرور</span></div>
            {subscriptionError ? (
              <div className="my-subscriptions-inline-state error"><AlertCircle size={20} /><div><strong>اطلاعات اشتراک دریافت نشد</strong><span>{subscriptionError}</span></div><button type="button" onClick={() => loadData(true)}>تلاش دوباره</button></div>
            ) : activeSubscription ? (
              <div className="my-current-subscription-card">
                <div className="my-current-subscription-main"><span className="my-current-subscription-icon"><WalletCards size={26} /></span><div><span className="my-current-kicker">طرح انتخاب‌شده</span><h3>{activeSubscription.plan?.name || "طرح اشتراک"}</h3><span className={`subscription-status-pill ${getSubscriptionStatus(activeSubscription).tone}`}>{getSubscriptionStatus(activeSubscription).label}</span></div></div>
                <div className="my-current-subscription-dates"><div><CalendarDays size={16} /><span>شروع اعتبار</span><strong>{formatDate(activeSubscription.start_date)}</strong></div><div><CalendarClock size={16} /><span>پایان اعتبار</span><strong>{formatDate(activeSubscription.end_date)}</strong></div></div>
                <div className="my-current-subscription-footer"><span><CheckCircle2 size={15} /> وضعیت اعتبار مستقیماً از بک‌اند محاسبه شده است.</span>{activeSubscription.status === "ACTIVE" && <button type="button" className="my-cancel-subscription-button" onClick={() => setCancelTarget(activeSubscription)}>درخواست لغو اشتراک</button>}</div>
              </div>
            ) : (
              <div className="my-subscriptions-empty-current"><span><CalendarClock size={23} /></span><div><strong>اشتراک معتبری برای حساب شما ثبت نشده است</strong><p>برای مشاهده طرح‌های قابل تهیه، فهرست طرح‌ها را بررسی کن.</p></div><Link to="/subscription-plans">دیدن طرح‌ها <ArrowLeft size={15} /></Link></div>
            )}
          </section>

          <section className="my-subscriptions-history-section">
            <div className="my-subscriptions-panel-heading"><div><span className="subscription-section-kicker">تاریخچه عضویت</span><h2>تمام اشتراک‌ها</h2><p>رکوردهای قبلی حذف نمی‌شوند و وضعیت هرکدام قابل مشاهده است.</p></div></div>
            {subscriptionError ? <div className="my-subscriptions-simple-error">{subscriptionError}</div> : subscriptions.length === 0 ? (
              <div className="my-subscriptions-empty"><History size={25} /><strong>هنوز سابقه اشتراکی وجود ندارد</strong><span>پس از فعال‌سازی اولین اشتراک، سوابق اینجا نمایش داده می‌شوند.</span></div>
            ) : (
              <div className="my-subscription-history-list">
                {subscriptions.map((subscription) => {
                  const status = getSubscriptionStatus(subscription);
                  return (
                    <article className="my-subscription-history-card" key={subscription.id}>
                      <div className="my-history-plan"><span><FileText size={18} /></span><div><strong>{subscription.plan?.name || "طرح اشتراک"}</strong><small>شناسه اشتراک: {subscription.id}</small></div></div>
                      <div className="my-history-date"><small>تاریخ شروع</small><strong>{formatDate(subscription.start_date)}</strong></div>
                      <div className="my-history-date"><small>تاریخ پایان</small><strong>{formatDate(subscription.end_date)}</strong></div>
                      <span className={`subscription-status-pill ${status.tone}`}>{status.label}</span>
                      {subscription.status === "ACTIVE" && <button type="button" className="my-history-cancel" onClick={() => setCancelTarget(subscription)}>لغو</button>}
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          <section className="my-subscriptions-payments-section">
            <div className="my-subscriptions-panel-heading"><div><span className="subscription-section-kicker">سوابق مالی</span><h2>تاریخچه پرداخت‌ها</h2><p>وضعیت و شماره پیگیری هر درخواست پرداخت در این فهرست نگهداری می‌شود.</p></div></div>
            {paymentError ? <div className="my-subscriptions-simple-error">{paymentError}</div> : payments.length === 0 ? (
              <div className="my-subscriptions-empty"><CreditCard size={25} /><strong>پرداختی برای نمایش وجود ندارد</strong><span>پرداخت‌های آزمایشی ساخته‌شده از طرح‌ها در این بخش ثبت می‌شوند.</span></div>
            ) : (
              <div className="my-payment-list">
                {payments.map((payment) => {
                  const status = getPaymentStatus(payment);
                  return (
                    <article className="my-payment-card" key={payment.id}>
                      <div className="my-payment-leading"><span><CreditCard size={18} /></span><div><strong>{payment.plan_name || `طرح شماره ${payment.plan}`}</strong><small>{formatDate(payment.created_at, true)}</small></div></div>
                      <div className="my-payment-amount"><small>مبلغ</small><strong>{formatAmount(payment.amount)}</strong></div>
                      <span className={`subscription-status-pill ${status.tone}`}>{status.label}</span>
                      <button type="button" className="my-payment-detail-button" onClick={() => openPaymentDetail(payment)} disabled={detailLoading}>جزئیات <ArrowLeft size={14} /></button>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
          <p className="my-subscriptions-footnote"><ShieldCheck size={14} /> سوابق نمایش‌داده‌شده از API دریافت می‌شوند؛ هیچ مبلغ یا اشتراکی صرفاً در مرورگر ساخته نشده است.</p>
        </>
      )}

      {cancelTarget && (
        <div className="subscription-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !cancelling) setCancelTarget(null); }}>
          <section className="my-subscription-confirm-modal" role="alertdialog" aria-modal="true" aria-labelledby="my-cancel-title">
            <span className="my-confirm-icon"><AlertCircle size={25} /></span>
            <h2 id="my-cancel-title">لغو اشتراک</h2>
            <p>اشتراک «{cancelTarget.plan?.name || "انتخاب‌شده"}» لغو شود؟ این درخواست در سرور ثبت خواهد شد و وضعیت اشتراک به «لغوشده» تغییر می‌کند.</p>
            <div className="my-confirm-actions"><button type="button" className="subscription-secondary-button" onClick={() => setCancelTarget(null)} disabled={cancelling}>انصراف</button><button type="button" className="my-confirm-danger-button" onClick={handleCancel} disabled={cancelling}>{cancelling ? <LoaderCircle size={16} className="subscription-spin" /> : <XCircle size={16} />} تأیید لغو</button></div>
          </section>
        </div>
      )}

      {paymentDetail && (
        <div className="subscription-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !detailLoading) setPaymentDetail(null); }}>
          <section className="my-payment-detail-modal" role="dialog" aria-modal="true" aria-labelledby="my-payment-detail-title">
            <header><div><span className="my-payment-detail-icon"><FileText size={20} /></span><div><h2 id="my-payment-detail-title">جزئیات پرداخت</h2><p>اطلاعات دقیق برگشتی از سرور</p></div></div><button type="button" onClick={() => setPaymentDetail(null)} aria-label="بستن" disabled={detailLoading}><X size={18} /></button></header>
            {paymentDetail.loading ? <div className="my-payment-detail-loading"><LoaderCircle size={24} className="subscription-spin" /> دریافت جزئیات...</div> : (
              <div className="my-payment-detail-content">
                {paymentDetail.error && <div className="subscription-inline-error"><AlertCircle size={16} />{paymentDetail.error}</div>}
                <div className="my-payment-detail-status"><span>وضعیت پرداخت</span><b className={`subscription-status-pill ${getPaymentStatus(paymentDetail.payment).tone}`}>{getPaymentStatus(paymentDetail.payment).label}</b></div>
                <div><small>نام طرح</small><strong>{paymentDetail.payment.plan_name || `طرح ${paymentDetail.payment.plan || "—"}`}</strong></div>
                <div><small>مبلغ پرداخت</small><strong>{formatAmount(paymentDetail.payment.amount)}</strong></div>
                <div><small>مدت طرح</small><strong>{formatDuration(paymentDetail.payment.duration_days)}</strong></div>
                <div><small>شماره پیگیری آزمایشی</small><strong className="my-payment-authority">{paymentDetail.payment.gateway_reference || "ثبت نشده"}</strong></div>
                <div><small>شناسه پرداخت</small><strong className="my-payment-authority">{paymentDetail.payment.authority || "—"}</strong></div>
                <div><small>زمان ایجاد</small><strong>{formatDate(paymentDetail.payment.created_at, true)}</strong></div>
                <div><small>زمان پرداخت موفق</small><strong>{formatDate(paymentDetail.payment.paid_at, true)}</strong></div>
                <div><small>شناسه اشتراک ایجادشده</small><strong>{paymentDetail.payment.subscription_id || "برای این پرداخت اشتراکی ساخته نشده است"}</strong></div>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

export default MySubscriptions;
