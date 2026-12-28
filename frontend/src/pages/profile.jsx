import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  Mail,
  AtSign,
  ShieldCheck,
  LogOut,
  BookOpen,
  LoaderCircle,
  LockKeyhole,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import { changePassword } from "../services/auth";
import "./profile.css";

const ROLE_NAMES = {
  ADMIN: "مدیر کل",
  LIBRARIAN: "کتابدار",
  USER: "کاربر عضو",
};

function getErrorMessage(error) {
  const data = error?.response?.data;
  if (data?.detail) return data.detail;
  if (data && typeof data === "object") {
    const values = Object.entries(data).flatMap(([key, value]) => {
      const label = key === "current_password"
        ? "رمز عبور فعلی"
        : key === "new_password"
          ? "رمز عبور جدید"
          : key;
      return (Array.isArray(value) ? value : [value]).map(
        (item) => `${label}: ${String(item)}`
      );
    });
    if (values.length) return values.join(" | ");
  }
  return error?.message || "تغییر رمز عبور انجام نشد. دوباره تلاش کنید.";
}

function Profile() {
  const { user, loading, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [passwordData, setPasswordData] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate("/login", { replace: true });
    }
  }, [loading, isAuthenticated, navigate]);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const handlePasswordChange = async (event) => {
    event.preventDefault();
    setPasswordError("");

    if (passwordData.new_password.length < 8) {
      setPasswordError("رمز عبور جدید باید حداقل ۸ کاراکتر داشته باشد.");
      return;
    }

    if (passwordData.new_password !== passwordData.confirm_password) {
      setPasswordError("تکرار رمز عبور جدید با رمز عبور واردشده مطابقت ندارد.");
      return;
    }

    if (passwordData.current_password === passwordData.new_password) {
      setPasswordError("رمز عبور جدید باید با رمز عبور فعلی متفاوت باشد.");
      return;
    }

    setPasswordLoading(true);
    try {
      await changePassword({
        current_password: passwordData.current_password,
        new_password: passwordData.new_password,
      });

      // The API revokes outstanding refresh tokens after a password change.
      logout();
      navigate("/login", {
        replace: true,
        state: {
          successMessage: "رمز عبور با موفقیت تغییر کرد. برای ادامه با رمز جدید وارد شوید.",
        },
      });
    } catch (error) {
      setPasswordError(getErrorMessage(error));
    } finally {
      setPasswordLoading(false);
    }
  };

  const handlePasswordFieldChange = (event) => {
    const { name, value } = event.target;
    setPasswordData((current) => ({ ...current, [name]: value }));
    if (passwordError) setPasswordError("");
  };

  if (loading || !user) {
    return (
      <div className="profile-loading">
        <LoaderCircle size={30} className="profile-spinner" />
        <span>در حال دریافت اطلاعات حساب...</span>
      </div>
    );
  }

  const fullName =
    [user.first_name, user.last_name].filter(Boolean).join(" ") ||
    user.display_name ||
    user.username ||
    "کاربر کتابخانه";
  const role = ROLE_NAMES[String(user.role || "").toUpperCase()] || user.role || "کاربر";
  const initial = fullName.trim().charAt(0).toUpperCase();

  return (
    <main className="profile-page" dir="rtl">
      <section className="profile-container">
        <div className="profile-heading">
          <div>
            <span className="profile-eyebrow">حساب کاربری</span>
            <h1>پروفایل من</h1>
            <p>اطلاعات حساب و تنظیمات امنیتی خود را مدیریت کنید.</p>
          </div>
          <div className="profile-heading-icon">
            <UserRound size={27} />
          </div>
        </div>

        <section className="profile-card">
          <div className="profile-user-header">
            <div className="profile-avatar">{initial}</div>
            <div className="profile-user-info">
              <h2>{fullName}</h2>
              <span className="profile-username">@{user.username || "user"}</span>
              <span className="profile-role">
                <ShieldCheck size={15} />
                {role}
              </span>
            </div>
            <span className={`profile-account-status ${user.is_active ? "active" : "inactive"}`}>
              <i />
              {user.is_active ? "حساب فعال" : "حساب غیرفعال"}
            </span>
          </div>

          <div className="profile-divider" />

          <div className="profile-details-heading">
            <BookOpen size={19} />
            <h3>اطلاعات حساب</h3>
          </div>

          <div className="profile-details-grid">
            <div className="profile-detail">
              <div className="profile-detail-icon"><UserRound size={19} /></div>
              <div>
                <span>نام</span>
                <strong>{user.first_name || "ثبت نشده"}</strong>
              </div>
            </div>
            <div className="profile-detail">
              <div className="profile-detail-icon"><UserRound size={19} /></div>
              <div>
                <span>نام خانوادگی</span>
                <strong>{user.last_name || "ثبت نشده"}</strong>
              </div>
            </div>
            <div className="profile-detail">
              <div className="profile-detail-icon"><AtSign size={19} /></div>
              <div>
                <span>نام کاربری</span>
                <strong>{user.username || "ثبت نشده"}</strong>
              </div>
            </div>
            <div className="profile-detail">
              <div className="profile-detail-icon"><Mail size={19} /></div>
              <div>
                <span>ایمیل</span>
                <strong>{user.email || "ثبت نشده"}</strong>
              </div>
            </div>
          </div>

          <div className="profile-divider" />

          <div className="profile-actions">
            <p>برای پایان دادن به نشست خود از حساب کاربری خارج شوید.</p>
            <button type="button" className="profile-logout-button" onClick={handleLogout}>
              <LogOut size={18} />
              خروج از حساب کاربری
            </button>
          </div>
        </section>

        <section className="profile-password-card">
          <div className="profile-password-heading">
            <div className="profile-password-icon"><LockKeyhole size={21} /></div>
            <div>
              <h2>تغییر رمز عبور</h2>
              <p>برای امنیت حساب، رمز فعلی و رمز جدید خود را وارد کنید.</p>
            </div>
          </div>

          <form className="profile-password-form" onSubmit={handlePasswordChange}>
            <label className="profile-password-field">
              <span>رمز عبور فعلی</span>
              <input
                type="password"
                name="current_password"
                value={passwordData.current_password}
                onChange={handlePasswordFieldChange}
                autoComplete="current-password"
                required
                placeholder="رمز عبور فعلی"
              />
            </label>
            <div className="profile-password-grid">
              <label className="profile-password-field">
                <span>رمز عبور جدید</span>
                <input
                  type="password"
                  name="new_password"
                  value={passwordData.new_password}
                  onChange={handlePasswordFieldChange}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  placeholder="حداقل ۸ کاراکتر"
                />
              </label>
              <label className="profile-password-field">
                <span>تکرار رمز عبور جدید</span>
                <input
                  type="password"
                  name="confirm_password"
                  value={passwordData.confirm_password}
                  onChange={handlePasswordFieldChange}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  placeholder="رمز جدید را تکرار کنید"
                />
              </label>
            </div>

            {passwordError && (
              <div className="profile-password-message error" role="alert">
                <AlertCircle size={17} />
                <span>{passwordError}</span>
              </div>
            )}

            <div className="profile-password-footer">
              <span><CheckCircle2 size={15} /> پس از تغییر رمز، ورود مجدد لازم است.</span>
              <button type="submit" disabled={passwordLoading}>
                {passwordLoading ? <LoaderCircle size={17} className="profile-spinner" /> : <LockKeyhole size={17} />}
                {passwordLoading ? "در حال تغییر..." : "تغییر رمز عبور"}
              </button>
            </div>
          </form>
        </section>
      </section>
    </main>
  );
}

export default Profile;
