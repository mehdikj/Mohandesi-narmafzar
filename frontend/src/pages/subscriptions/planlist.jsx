import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Clock3,
  CreditCard,
  Crown,
  Layers3,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  WalletCards,
  X,
  XCircle,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { getSubscriptionPlans } from "../../services/subscriptions";
import { completeMockPayment, createPayment } from "../../services/payments";
import {
  formatAmount,
  formatDuration,
  getErrorMessage,
  fetchAllPages,
} from "./subscriptionUtils";

import "./planlist.css";

function PlanList() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pageError, setPageError] = useState("");
  const [checkout, setCheckout] = useState(null);
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [notice, setNotice] = useState("");

  const loadPlans = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true);
    else setLoading(true);
    setPageError("");

    try {
      const data = await fetchAllPages(getSubscriptionPlans);
      setPlans(data);
    } catch (error) {
      setPageError(getErrorMessage(error, "دریافت طرح‌های اشتراک با خطا روبه‌رو شد."));
      setPlans([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadPlans();
  }, [loadPlans]);

  useEffect(() => {
    if (!notice) return undefined;
    const timeout = window.setTimeout(() => setNotice(""), 5000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  useEffect(() => {
    if (!checkout) return undefined;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !checkoutBusy) setCheckout(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [checkout, checkoutBusy]);

  const activePlans = useMemo(() => plans.filter((plan) => plan.is_active !== false), [plans]);

  const beginCheckout = async (plan) => {
    if (!isAuthenticated) {
      navigate("/login", {
        state: { from: { pathname: location.pathname, search: location.search, hash: location.hash } },
      });
      return;
    }

    if (Number(plan.price) <= 0) {
      setNotice("این طرح قیمت قابل پرداختی ندارد و از درگاه آزمایشی قابل خرید نیست. برای فعال‌سازی آن با مدیر سامانه تماس بگیرید.");
      return;
    }

    setCheckoutBusy(true);
    setNotice("");
    try {
      const response = await createPayment(plan.id);
      const payment = response?.payment;
      if (!payment?.authority || !response?.mock_token || !response?.mock_complete_endpoint) {
        throw new Error("پاسخ درگاه آزمایشی کامل نیست؛ پرداخت جدید ساخته نشد.");
      }
      setCheckout({
        stage: "confirm",
        plan,
        payment,
        token: response.mock_token,
        endpoint: response.mock_complete_endpoint,
        message: response.message || "پرداخت آزمایشی ایجاد شد. هیچ مبلغ واقعی کسر نمی‌شود.",
        error: "",
      });
    } catch (error) {
      setNotice(getErrorMessage(error, "ساخت پرداخت آزمایشی ناموفق بود."));
    } finally {
      setCheckoutBusy(false);
    }
  };

  const completeCheckout = async (outcome) => {
    if (!checkout || checkoutBusy) return;
    setCheckoutBusy(true);
    setCheckout((current) => ({ ...current, error: "" }));
    try {
      const payment = await completeMockPayment(
        checkout.endpoint,
        checkout.token,
        outcome
      );
      setCheckout((current) => ({
        ...current,
        stage: "result",
        result: payment,
        outcome,
        error: "",
      }));
    } catch (error) {
      setCheckout((current) => ({
        ...current,
        error: getErrorMessage(error, "تکمیل پرداخت آزمایشی ناموفق بود."),
      }));
    } finally {
      setCheckoutBusy(false);
    }
  };

  const closeCheckout = () => {
    if (checkoutBusy) return;
    setCheckout(null);
  };

  return (
    <main className="subscription-page plan-list-page">
      <section className="subscription-hero">
        <div className="subscription-hero-orb subscription-hero-orb-one" />
        <div className="subscription-hero-orb subscription-hero-orb-two" />
        <div className="subscription-hero-content">
          <span className="subscription-eyebrow"><Sparkles size={14} /> عضویت در کتابخانه دیجیتال</span>
          <h1>دسترسی بیشتر، مسیر یادگیری گسترده‌تر</h1>
          <p>طرح مناسب خودت را انتخاب کن و از منابعی که برای اعضای اشتراکی در نظر گرفته شده‌اند استفاده کن.</p>
          <div className="subscription-hero-actions">
            <a href="#available-plans" className="subscription-hero-button">مشاهده طرح‌ها <ArrowLeft size={17} /></a>
            {isAuthenticated && <Link to="/my-subscriptions" className="subscription-hero-link">مشاهده اشتراک‌های من</Link>}
          </div>
          <div className="subscription-hero-points">
            <span><ShieldCheck size={15} /> مدیریت امن از طریق حساب کاربری</span>
            <span><Clock3 size={15} /> مدت اعتبار مشخص و شفاف</span>
            <span><WalletCards size={15} /> سابقه پرداخت قابل پیگیری</span>
          </div>
        </div>
        <div className="subscription-hero-art" aria-hidden="true">
          <div className="subscription-hero-art-glow" />
          <div className="subscription-hero-book"><BookOpen size={70} strokeWidth={1.35} /></div>
          <span className="subscription-hero-art-chip chip-top"><Crown size={16} /> عضویت ویژه</span>
          <span className="subscription-hero-art-chip chip-bottom"><BadgeCheck size={16} /> دسترسی کنترل‌شده</span>
        </div>
      </section>

      <section className="subscription-intro-row">
        <div>
          <span className="subscription-section-kicker">انتخاب هوشمندانه</span>
          <h2 id="available-plans">طرح‌های در دسترس</h2>
          <p>جزئیات هر طرح از سامانه دریافت می‌شود؛ قیمت و مدت اعتبار قبل از شروع پرداخت نمایش داده شده‌اند.</p>
        </div>
        <button type="button" className="subscription-icon-button" onClick={() => loadPlans(true)} disabled={refreshing} aria-label="به‌روزرسانی طرح‌ها" title="به‌روزرسانی طرح‌ها">
          <RefreshCw size={17} className={refreshing ? "subscription-spin" : ""} />
        </button>
      </section>

      {notice && <div className="subscription-notice" role="status"><AlertCircle size={17} /><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="بستن پیام"><X size={15} /></button></div>}

      {loading ? (
        <div className="subscription-state"><LoaderCircle size={30} className="subscription-spin" /><strong>در حال دریافت طرح‌ها</strong><span>فهرست طرح‌های فعال کتابخانه در حال بارگذاری است.</span></div>
      ) : pageError ? (
        <div className="subscription-state subscription-state-error"><AlertCircle size={30} /><strong>بارگذاری طرح‌ها انجام نشد</strong><span>{pageError}</span><button type="button" className="subscription-primary-button" onClick={() => loadPlans()}>تلاش دوباره</button></div>
      ) : activePlans.length === 0 ? (
        <div className="subscription-state"><Layers3 size={32} /><strong>در حال حاضر طرح فعالی وجود ندارد</strong><span>بعداً دوباره سر بزن؛ به محض فعال‌شدن طرح جدید، اینجا نمایش داده می‌شود.</span></div>
      ) : (
        <div className="subscription-plan-grid">
          {activePlans.map((plan, index) => {
            const canPay = Number(plan.price) > 0;
            return (
              <article className={`subscription-plan-card ${index === 1 ? "subscription-plan-card-featured" : ""}`} key={plan.id}>
                <div className="subscription-plan-card-top">
                  <span className="subscription-plan-icon"><BookOpen size={23} /></span>
                  <span className="subscription-plan-index">طرح {String(index + 1).padStart(2, "0")}</span>
                </div>
                <h3>{plan.name}</h3>
                <p className="subscription-plan-description">{plan.description || "دسترسی اشتراکی به منابع منتخب کتابخانه دیجیتال."}</p>
                <div className="subscription-plan-price">
                  {canPay ? <><strong>{formatAmount(plan.price)}</strong><span>مبلغ ثبت‌شده</span></> : <><strong>رایگان</strong><span>بدون هزینه</span></>}
                </div>
                <div className="subscription-plan-details">
                  <div><CalendarDays size={17} /><span>مدت اعتبار</span><strong>{formatDuration(plan.duration_days)}</strong></div>
                  <div><ShieldCheck size={17} /><span>نوع دسترسی</span><strong>مطابق مجوزهای طرح</strong></div>
                </div>
                <button type="button" className="subscription-plan-cta" onClick={() => beginCheckout(plan)} disabled={checkoutBusy || !canPay} title={!canPay ? "این طرح از طریق درگاه آزمایشی قابل خرید نیست" : "شروع پرداخت آزمایشی"}>
                  {checkoutBusy ? <LoaderCircle size={17} className="subscription-spin" /> : <CreditCard size={17} />}
                  {canPay ? "شروع پرداخت آزمایشی" : "خرید از درگاه در دسترس نیست"}
                </button>
                {!canPay && <span className="subscription-plan-hint">فعال‌سازی طرح رایگان از مسیر مدیریتی انجام می‌شود.</span>}
              </article>
            );
          })}
        </div>
      )}

      <section className="subscription-trust-strip">
        <div><LockKeyhole size={19} /><span><strong>پرداخت امن در محیط آزمایشی</strong><small>در این نسخه هیچ پول واقعی دریافت نمی‌شود.</small></span></div>
        <div><CheckCircle2 size={19} /><span><strong>ثبت نتیجه در سوابق</strong><small>وضعیت پرداخت و اشتراک در حساب تو ثبت می‌شود.</small></span></div>
        <div><WalletCards size={19} /><span><strong>شفافیت وضعیت‌ها</strong><small>پرداخت‌های موفق و ناموفق قابل مشاهده‌اند.</small></span></div>
      </section>

      {checkout && (
        <div className="subscription-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) closeCheckout(); }}>
          <section className="subscription-checkout-modal" role="dialog" aria-modal="true" aria-labelledby="subscription-checkout-title">
            <header className="subscription-modal-header">
              <div><span className="subscription-modal-icon"><CreditCard size={20} /></span><div><h2 id="subscription-checkout-title">درگاه پرداخت آزمایشی</h2><p>فرآیند شبیه‌سازی‌شده؛ بدون برداشت وجه واقعی</p></div></div>
              <button type="button" onClick={closeCheckout} disabled={checkoutBusy} aria-label="بستن پنجره"><X size={19} /></button>
            </header>

            {checkout.stage === "confirm" ? (
              <div className="subscription-checkout-body">
                <div className="subscription-checkout-plan"><span>طرح انتخاب‌شده</span><strong>{checkout.plan.name}</strong><small>{formatDuration(checkout.payment.duration_days)} · مبلغ {formatAmount(checkout.payment.amount)}</small></div>
                <div className="subscription-payment-steps"><span className="done"><CheckCircle2 size={16} /> ایجاد درخواست</span><i /><span className="current"><CreditCard size={16} /> شبیه‌سازی نتیجه</span><i /><span><BadgeCheck size={16} /> ثبت اشتراک</span></div>
                <div className="subscription-test-warning"><ShieldCheck size={19} /><p>{checkout.message} این بخش صرفاً برای آزمون اتصال فرانت‌اند و بک‌اند است؛ اطلاعات کارت بانکی دریافت نمی‌شود.</p></div>
                {checkout.error && <div className="subscription-inline-error" role="alert"><AlertCircle size={16} />{checkout.error}</div>}
                <div className="subscription-checkout-actions">
                  <button type="button" className="subscription-payment-success" onClick={() => completeCheckout("success")} disabled={checkoutBusy}>{checkoutBusy ? <LoaderCircle size={17} className="subscription-spin" /> : <CheckCircle2 size={17} />} شبیه‌سازی پرداخت موفق</button>
                  <button type="button" className="subscription-payment-failed" onClick={() => completeCheckout("failed")} disabled={checkoutBusy}>{checkoutBusy ? <LoaderCircle size={17} className="subscription-spin" /> : <XCircle size={17} />} شبیه‌سازی پرداخت ناموفق</button>
                </div>
                <small className="subscription-token-note"><LockKeyhole size={13} /> توکن آزمایشی این درخواست طبق تنظیم بک‌اند ۱۵ دقیقه اعتبار دارد.</small>
              </div>
            ) : (
              <div className={`subscription-checkout-result ${checkout.result?.status === "SUCCESS" ? "success" : "failed"}`}>
                <span className="subscription-result-icon">{checkout.result?.status === "SUCCESS" ? <CheckCircle2 size={34} /> : <XCircle size={34} />}</span>
                <h3>{checkout.result?.status === "SUCCESS" ? "پرداخت آزمایشی با موفقیت ثبت شد" : "پرداخت آزمایشی ناموفق بود"}</h3>
                <p>{checkout.result?.status === "SUCCESS" ? "بک‌اند اشتراک مربوط به این پرداخت را ایجاد و فعال کرده است." : "هیچ اشتراکی برای این پرداخت فعال نشد. می‌توانی بعداً دوباره تلاش کنی."}</p>
                <div className="subscription-result-meta"><span>شماره پیگیری آزمایشی</span><strong>{checkout.result?.gateway_reference || "—"}</strong></div>
                <div className="subscription-modal-actions">
                  {checkout.result?.status === "SUCCESS" ? <button type="button" className="subscription-primary-button" onClick={() => navigate("/my-subscriptions")}>مشاهده اشتراک من <ArrowLeft size={16} /></button> : <button type="button" className="subscription-secondary-button" onClick={closeCheckout}>بستن</button>}
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  );
}

export default PlanList;
