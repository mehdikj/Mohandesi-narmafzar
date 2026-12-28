
import { useState } from "react";
import { Sun, Moon } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { registerUser } from "../services/auth";
import { useTheme } from "../context/ThemeContext";
import "./register.css";
import LibraryAnimation from "../components/common/libraryanimation";

function Register() {
  const navigate = useNavigate();
  const { theme, toggleTheme } = useTheme();

  const [formData, setFormData] = useState({
    username: "",
    first_name: "",
    last_name: "",
    email: "",
    display_name: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      await registerUser(formData);

      setSuccess("ثبت‌نام با موفقیت انجام شد. در حال انتقال به صفحه ورود...");

      setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (err) {
      const responseData = err.response?.data;

      if (responseData && typeof responseData === "object") {
        const firstError = Object.values(responseData).flat()[0];
        setError(
          typeof firstError === "string"
            ? firstError
            : "اطلاعات واردشده معتبر نیست."
        );
      } else {
        setError("ارتباط با سرور برقرار نشد. دوباره تلاش کن.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <button
        type="button"
        className="auth-theme-toggle-button"
        onClick={toggleTheme}
        aria-label={theme === "light" ? "فعال کردن حالت تاریک" : "فعال کردن حالت روشن"}
        title={theme === "light" ? "حالت تاریک" : "حالت روشن"}
      >
        {theme === "light" ? <Moon size={19} /> : <Sun size={19} />}
      </button>
      <LibraryAnimation />

      <div className="register-container">
        <h1>ایجاد حساب کاربری</h1>
        <p>برای ورود به دنیای کتابخانه دیجیتال ثبت‌نام کن.</p>

        <form onSubmit={handleSubmit}>
          <input
            name="first_name"
            placeholder="نام"
            value={formData.first_name}
            onChange={handleChange}
            required
          />

          <input
            name="last_name"
            placeholder="نام خانوادگی"
            value={formData.last_name}
            onChange={handleChange}
            required
          />

          <input
            name="username"
            placeholder="نام کاربری"
            value={formData.username}
            onChange={handleChange}
            required
          />

          <input
            name="display_name"
            placeholder="نام نمایشی"
            value={formData.display_name}
            onChange={handleChange}
            required
          />

          <input
            type="email"
            name="email"
            placeholder="ایمیل"
            value={formData.email}
            onChange={handleChange}
            required
          />

          <input
            type="password"
            name="password"
            placeholder="رمز عبور (حداقل ۸ کاراکتر)"
            value={formData.password}
            onChange={handleChange}
            minLength={8}
            required
          />

          {error && <div className="register-error">{error}</div>}
          {success && <div className="register-success">{success}</div>}

          <button type="submit" disabled={loading}>
            {loading ? "در حال ثبت‌نام..." : "ثبت‌نام"}
          </button>
        </form>

        <div className="register-login-link">
          قبلاً حساب ساخته‌ای؟ <Link to="/login">وارد شو</Link>
        </div>
      </div>
    </div>
  );
}

export default Register;
