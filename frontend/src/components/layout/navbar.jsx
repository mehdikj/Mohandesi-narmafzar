
import { NavLink } from "react-router-dom";
import {
  Home,
  BookOpen,
  Users,
  Layers,
  Bookmark,
} from "lucide-react";

import "./navbar.css";

function Navbar() {
  const navItems = [
    {
      title: "صفحه اصلی",
      path: "/",
      icon: Home,
    },
    {
      title: "منابع کتابخانه",
      path: "/resources",
      icon: BookOpen,
    },
    {
      title: "دسته‌بندی‌ها",
      path: "/categories",
      icon: Layers,
    },
    {
      title: "نویسندگان",
      path: "/authors",
      icon: Users,
    },
    {
      title: "علاقه‌مندی‌ها",
      path: "/favorites",
      icon: Bookmark,
    },
  ];

  return (
    <nav className="main-navbar">
      <div className="navbar-container">
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === "/"}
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
