
import { Link } from "react-router-dom";
import { BookOpen, Mail, Code } from "lucide-react";

import "./footer.css";

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-container">
        <div className="footer-about">
          <Link to="/" className="footer-brand">
            <BookOpen size={25} />
            <span>کتابخانه دیجیتال</span>
          </Link>

          <p>
            بستری برای دسترسی آسان به دانش، کتاب‌ها و منابع علمی
            در هر زمان و هر مکان.
          </p>
        </div>

        <div className="footer-links">
          <h3>دسترسی سریع</h3>
          <Link to="/">صفحه اصلی</Link>
          <Link to="/resources">منابع کتابخانه</Link>
          <Link to="/categories">دسته‌بندی‌ها</Link>
        </div>

        <div className="footer-contact">
          <h3>ارتباط با ما</h3>
          <a href="mailto:info@example.com">
            <Mail size={17} />
            <span>ایمیل پشتیبانی</span>
          </a>
          <a href="https://github.com/mehdikj/Mohandesi-narmafzar">
            <Code size={17} />
            <span>گیت‌هاب پروژه</span>
          </a>
        </div>
      </div>

      <div className="footer-bottom">
        <p>تمام حقوق این وب‌سایت محفوظ است.</p>
        <span>طراحی‌شده برای کتابخانه دیجیتال</span>
      </div>
    </footer>
  );
}

export default Footer;
