import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useLocation } from "react-router-dom";
import {
  Home,
  BookOpen,
  Users,
  Layers,
  Bookmark,
  BookPlus,
  Files,
  ClipboardList,
  UserCog,
  ShieldCheck,
  FileKey,
  FolderOpen,
  Menu,
  X,
  ChevronDown,
  CreditCard,
  TicketCheck,
  Settings2,
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import "./navbar.css";

function Navbar() {
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [managementOpen, setManagementOpen] = useState(false);
  const navRef = useRef(null);

  const role = String(user?.role || "").toUpperCase();
  const isLibrarian = role === "LIBRARIAN";
  const isAdmin = role === "ADMIN";

  const publicItems = useMemo(() => [
    { title: "صفحه اصلی", path: "/", icon: Home, end: true },
    { title: "منابع کتابخانه", path: "/resources", icon: BookOpen },
    { title: isAuthenticated && (isAdmin || isLibrarian) ? "مدیریت مجموعه‌ها" : "مجموعه منابع", path: "/collections", icon: FolderOpen },
    { title: "دسته‌بندی‌ها", path: "/categories", icon: Layers },
    { title: "نویسندگان", path: "/authors", icon: Users },
    { title: "علاقه‌مندی‌ها", path: "/favorites", icon: Bookmark },
    { title: "طرح‌های اشتراک", path: "/subscription-plans", icon: CreditCard },
    ...(isAuthenticated ? [{ title: "اشتراک‌های من", path: "/my-subscriptions", icon: TicketCheck }] : []),
  ], [isAuthenticated, isAdmin, isLibrarian]);

  const managementItems = useMemo(() => {
    const items = [];
    if (isAdmin) {
      items.push(
        { title: "مدیریت کاربران", path: "/admin/users", icon: UserCog },
        { title: "کنترل دسترسی", path: "/admin/access-control", icon: ShieldCheck },
        { title: "مدیریت طرح‌های اشتراک", path: "/admin/subscription-plans", icon: Settings2 },
        { title: "مدیریت اشتراک کاربران", path: "/admin/subscriptions", icon: TicketCheck },
      );
    }
    if (isAdmin || isLibrarian) {
      items.push(
        { title: "مدیریت منابع", path: "/admin/resources", icon: ClipboardList, end: true },
        { title: "ثبت منبع جدید", path: "/admin/resources/create", icon: BookPlus },
        { title: "ثبت گروهی منابع", path: "/admin/resources/bulk", icon: Files },
      );
    } else if (isAuthenticated) {
      items.push({ title: "منابع تحت مدیریت من", path: "/admin/resources", icon: FileKey, end: true });
    }
    return items;
  }, [isAdmin, isLibrarian, isAuthenticated]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMobileOpen(false);
      setManagementOpen(false);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!mobileOpen && !managementOpen) return undefined;
    const onPointerDown = (event) => {
      if (!navRef.current?.contains(event.target)) {
        setMobileOpen(false);
        setManagementOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        setManagementOpen(false);
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen, managementOpen]);

  const renderLink = (item, compact = false) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.path}
        to={item.path}
        end={Boolean(item.end || item.path === "/")}
        onClick={() => {
          setMobileOpen(false);
          setManagementOpen(false);
        }}
        className={({ isActive }) => `nav-item ${compact ? "nav-item-compact" : ""} ${isActive ? "active" : ""}`}
      >
        <Icon size={compact ? 17 : 16} strokeWidth={1.9} />
        <span>{item.title}</span>
      </NavLink>
    );
  };

  const isManagementRoute = managementItems.some((item) =>
    location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)
  );

  return (
    <nav ref={navRef} className="main-navbar" aria-label="ناوبری اصلی">
      <div className="navbar-container">
        <div className="navbar-desktop-links">
          {publicItems.map((item) => renderLink(item))}
        </div>

        {managementItems.length > 0 && (
          <div className="navbar-management-wrap">
            <button
              type="button"
              className={`navbar-management-trigger ${isManagementRoute || managementOpen ? "active" : ""}`}
              aria-expanded={managementOpen}
              aria-haspopup="true"
              onClick={() => setManagementOpen((current) => !current)}
            >
              <Settings2 size={16} />
              <span>مدیریت</span>
              <ChevronDown size={14} className={managementOpen ? "rotated" : ""} />
            </button>
            {managementOpen && <div className="navbar-management-menu" role="menu">{managementItems.map((item) => <div role="none" key={item.path}>{renderLink(item, true)}</div>)}</div>}
          </div>
        )}

        <button
          type="button"
          className="navbar-mobile-toggle"
          aria-label={mobileOpen ? "بستن منوی ناوبری" : "باز کردن منوی ناوبری"}
          aria-expanded={mobileOpen}
          aria-controls="navbar-mobile-panel"
          onClick={() => {
            setMobileOpen((current) => !current);
            setManagementOpen(false);
          }}
        >
          {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          <span>{mobileOpen ? "بستن منو" : "فهرست بخش‌ها"}</span>
        </button>
      </div>

      {mobileOpen && <div className="navbar-mobile-panel" id="navbar-mobile-panel">
        <div className="navbar-mobile-section"><span className="navbar-mobile-section-title">بخش‌های کتابخانه</span><div className="navbar-mobile-grid">{publicItems.map((item) => renderLink(item, true))}</div></div>
        {managementItems.length > 0 && <div className="navbar-mobile-section"><span className="navbar-mobile-section-title">بخش مدیریت</span><div className="navbar-mobile-grid">{managementItems.map((item) => renderLink(item, true))}</div></div>}
      </div>}
    </nav>
  );
}

export default Navbar;
