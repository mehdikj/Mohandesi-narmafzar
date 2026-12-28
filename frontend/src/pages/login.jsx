
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Eye, EyeOff, LogIn, Sun, Moon } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

import "./login.css";
import LibraryAnimation from "../components/common/libraryanimation";

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();

  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
    setLoading(true);

    try {
      await login(formData);

      const destination = location.state?.from;
      const returnPath = destination
        ? `${destination.pathname}${destination.search || ""}${destination.hash || ""}`
        : "/";

      navigate(returnPath, { replace: true });
    } catch (err) {
      const responseData = err.response?.data;

      if (responseData && typeof responseData === "object") {
        const firstError = Object.values(responseData).flat()[0];

        setError(
          typeof firstError === "string"
            ? firstError
            : "نام کاربری یا رمز عبور صحیح نیست."
        );
      } else {
        setError("ارتباط با سرور برقرار نشد. دوباره تلاش کن.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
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

      <div className="login-container">
        <div className="login-icon">
          <LogIn size={28} />
        </div>

        <h1>خوش برگشتی!</h1>
        <p>برای ادامه مسیر یادگیری وارد حساب کاربری خودت شو.</p>

        {location.state?.successMessage && (
          <div className="login-success" role="status">
            {location.state.successMessage}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="login-field">
            <label htmlFor="username">نام کاربری</label>
            <input
              id="username"
              type="text"
              name="username"
              placeholder="نام کاربری خود را وارد کن"
              value={formData.username}
              onChange={handleChange}
              required
            />
          </div>

          <div className="login-field">
            <label htmlFor="password">رمز عبور</label>

            <div className="login-password-wrapper">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="رمز عبور خود را وارد کن"
                value={formData.password}
                onChange={handleChange}
                required
              />

              <button
                type="button"
                className="login-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword
                    ? "مخفی کردن رمز عبور"
                    : "نمایش رمز عبور"
                }
              >
                {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
              </button>
            </div>
          </div>

          {error && <div className="login-error">{error}</div>}

          <button
            type="submit"
            className="login-submit"
            disabled={loading}
          >
            {loading ? "در حال ورود..." : "ورود به حساب کاربری"}
          </button>
        </form>

        <div className="login-register-link">
          هنوز حساب کاربری نداری؟
          <Link to="/register"> ثبت‌نام کن</Link>
        </div>
      </div>
    </div>
  );
}

export default Login;
