import "./header.css";
import { Link } from "react-router-dom";
import {
  Search,
  BookOpen,
  UserRound,
  LogIn,
  Menu,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

function Header() {
  const { user, isAuthenticated, logout } = useAuth();

  return (
    <header className="site-header">
      <div className="header-container">

        <Link to="/" className="brand">
          <div className="brand-icon">
            <BookOpen size={25} />
          </div>

          <div className="brand-text">
            <span className="brand-name">کتابخانه دیجیتال</span>
            <span className="brand-caption">دانش و آگاهی، همیشه در دسترس</span>
          </div>
        </Link>

        <div className="header-search">
          <Search size={19} />

          <input
            type="text"
            placeholder="جست‌وجوی کتاب، مقاله، نویسنده..."
          />

          <span className="search-shortcut">جست‌وجو</span>
        </div>

        <div className="header-actions">

          {isAuthenticated ? (
            <>
              <Link to="/profile" className="profile-link">
                <UserRound size={19} />
                <span>{user?.display_name || user?.username}</span>
              </Link>

              <button
                className="header-login-button"
                onClick={logout}
              >
                خروج
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="header-login-button">
                <LogIn size={18} />
                <span>ورود</span>
              </Link>

              <Link to="/register" className="header-register-button">
                ثبت‌نام
              </Link>
            </>
          )}

          <button className="mobile-menu-button" aria-label="باز کردن منو">
            <Menu size={23} />
          </button>

        </div>
      </div>
    </header>
  );
}

export default Header;
