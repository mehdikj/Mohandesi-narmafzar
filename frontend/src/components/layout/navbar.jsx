
import { NavLink } from "react-router-dom";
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
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";

import "./navbar.css";

function Navbar() {
  const { user, isAuthenticated } = useAuth();

  const role = String(user?.role || "").toUpperCase();
  const isLibrarian = role === "LIBRARIAN";
  const isAdmin = role === "ADMIN";

  const navItems = [
    { title: "صفحه اصلی", path: "/", icon: Home },
    { title: "منابع کتابخانه", path: "/resources", icon: BookOpen },
    { title: isAuthenticated && (isAdmin || isLibrarian) ? "مدیریت مجموعه‌ها" : "مجموعه منابع", path: "/collections", icon: FolderOpen },
    { title: "دسته‌بندی‌ها", path: "/categories", icon: Layers },
    { title: "نویسندگان", path: "/authors", icon: Users },
    { title: "علاقه‌مندی‌ها", path: "/favorites", icon: Bookmark },
  ];

  const managementItems = [];

  if (isAuthenticated && isAdmin) {
    managementItems.push(
      {
        title: "مدیریت کاربران",
        path: "/admin/users",
        icon: UserCog,
      },
      {
        title: "کنترل دسترسی",
        path: "/admin/access-control",
        icon: ShieldCheck,
      }
    );
  }

  if (isAuthenticated && (isAdmin || isLibrarian)) {
    managementItems.push(
      {
        title: "مدیریت منابع",
        path: "/admin/resources",
        icon: ClipboardList,
      },
      {
        title: "ثبت منبع جدید",
        path: "/admin/resources/create",
        icon: BookPlus,
      },
      {
        title: "ثبت گروهی منابع",
        path: "/admin/resources/bulk",
        icon: Files,
      }
    );
  } else if (isAuthenticated) {
    managementItems.push({
      title: "منابع تحت مدیریت من",
      path: "/admin/resources",
      icon: FileKey,
    });
  }

  const allItems = [...navItems, ...managementItems];

  return (
    <nav className="main-navbar">
      <div className="navbar-container">
        {allItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={
                item.path === "/" ||
                item.path === "/admin/resources"
              }
              className={({ isActive }) =>
                `nav-item ${isActive ? "active" : ""}`
              }
            >
              <Icon size={17} />
              <span>{item.title}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

export default Navbar;
