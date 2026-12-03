import "./home.css";
import { Search, BookOpen, GraduationCap, Users } from "lucide-react";

function Home() {
  return (
    <div className="home-page">
      <section className="hero-section">
        <div className="hero-content">
          <span className="hero-badge">
            <BookOpen size={16} />
            دنیایی از دانش در دستان شما
          </span>

          <h1>
            دانش را کشف کن،
            <span> فراتر از همیشه بیاموز</span>
          </h1>

          <p>
            به کتابخانه دیجیتال خوش آمدید؛ جایی برای دسترسی به کتاب‌ها،
            مقالات و منابع علمی مورد نیاز شما.
          </p>

          <div className="hero-search">
            <Search size={21} />
            <input
              type="text"
              placeholder="نام کتاب، مقاله یا نویسنده را جست‌وجو کنید..."
            />
            <button>جست‌وجو</button>
          </div>
        </div>

        <div className="hero-visual">
          <div className="hero-book-icon">
            <BookOpen size={110} strokeWidth={1.2} />
          </div>

          <div className="floating-card">
            <GraduationCap size={23} />
            <span>مسیر یادگیری تو از اینجا شروع می‌شود</span>
          </div>
        </div>
      </section>

      <section className="home-stats">
        <div className="stat-item">
          <BookOpen size={25} />
          <div>
            <strong>منابع علمی</strong>
            <span>دسترسی به منابع کتابخانه</span>
          </div>
        </div>

        <div className="stat-item">
          <Users size={25} />
          <div>
            <strong>جامعه علمی</strong>
            <span>برای دانشجویان و پژوهشگران</span>
          </div>
        </div>

        <div className="stat-item">
          <GraduationCap size={25} />
          <div>
            <strong>یادگیری آسان</strong>
            <span>دانش همیشه در دسترس</span>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Home;
