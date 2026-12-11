
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  UserRound,
  Mail,
  AtSign,
  ShieldCheck,
  LogOut,
  BookOpen,
  LoaderCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext";
import "./profile.css";

function Profile() {
  const { user, loading, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !isAuthenticated) {
      navigate("/login", { replace: true });
    }
  }, [loading, isAuthenticated, navigate]);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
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

  const roleNames = {
    super_admin: "مدیر کل",
    admin: "مدیر",
    librarian: "کتابدار",
    registered_user: "کاربر عضو",
    user: "کاربر",
  };

  const role = roleNames[user.role] || user.role || "کاربر";

  const initial = fullName.trim().charAt(0).toUpperCase();

  return (
    <main className="profile-page" dir="rtl">
      <section className="profile-container">
        <div className="profile-heading">
          <div>
            <span className="profile-eyebrow">حساب کاربری</span>
            <h1>پروفایل من</h1>
            <p>اطلاعات حساب کاربری خود را مشاهده کنید.</p>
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
              <span className="profile-username">
                @{user.username || "user"}
              </span>
              <span className="profile-role">
                <ShieldCheck size={15} />
                {role}
              </span>
            </div>
          </div>

          <div className="profile-divider" />

          <div className="profile-details-heading">
            <BookOpen size={19} />
            <h3>اطلاعات حساب</h3>
          </div>

          <div className="profile-details-grid">
            <div className="profile-detail">
              <div className="profile-detail-icon">
                <UserRound size={19} />
              </div>
              <div>
                <span>نام</span>
                <strong>{user.first_name || "ثبت نشده"}</strong>
              </div>
            </div>

            <div className="profile-detail">
              <div className="profile-detail-icon">
                <UserRound size={19} />
              </div>
              <div>
                <span>نام خانوادگی</span>
                <strong>{user.last_name || "ثبت نشده"}</strong>
              </div>
            </div>

            <div className="profile-detail">
              <div className="profile-detail-icon">
                <AtSign size={19} />
              </div>
              <div>
                <span>نام کاربری</span>
                <strong>{user.username || "ثبت نشده"}</strong>
              </div>
            </div>

            <div className="profile-detail">
              <div className="profile-detail-icon">
                <Mail size={19} />
              </div>
              <div>
                <span>ایمیل</span>
                <strong>{user.email || "ثبت نشده"}</strong>
              </div>
            </div>
          </div>

          <div className="profile-divider" />

          <div className="profile-actions">
            <p>برای پایان دادن به نشست خود از حساب کاربری خارج شوید.</p>

            <button
              type="button"
              className="profile-logout-button"
              onClick={handleLogout}
            >
              <LogOut size={18} />
              خروج از حساب کاربری
            </button>
          </div>
        </section>
      </section>
    </main>
  );
}

export default Profile;
