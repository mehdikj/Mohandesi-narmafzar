import "./header.css";
import { Link } from "react-router-dom";
import {
  Search,
  BookOpen,
  UserRound,
  LogIn,
  Sun,
  Moon,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useTheme } from "../../context/ThemeContext";

function Header() {
  const { user, isAuthenticated, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();

  return (
    <header className="site-header">
      <div className="header-container">

        <Link to="/" className="brand">
          <div className="brand-icon">
            <BookOpen size={25} />
          </div>

          <div className="brand-text">
            <span className="brand-name">کتابخانه دیجیتال</span>
            <span className="brand-caption">
              دانش و آگاهی، همیشه در دسترس
            </span>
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

          <button
            type="button"
            className="theme-toggle-button"
            onClick={toggleTheme}
            aria-label={
              theme === "light"
                ? "فعال کردن حالت تاریک"
                : "فعال کردن حالت روشن"
            }
            title={
              theme === "light"
                ? "حالت تاریک"
                : "حالت روشن"
            }
          >
            {theme === "light" ? (
              <Moon size={19} />
            ) : (
              <Sun size={19} />
            )}
          </button>

          {isAuthenticated ? (
            <>
              <Link to="/profile" className="profile-link">
                <UserRound size={19} />
                <span>
                  {user?.display_name || user?.username}
                </span>
              </Link>

              <button
                type="button"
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

        </div>
      </div>
    </header>
  );
}

export default Header;