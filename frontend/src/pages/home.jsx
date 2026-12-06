
import { motion } from "framer-motion";
import {
  Search,
  BookOpen,
  Sparkles,
  ArrowLeft,
  GraduationCap,
  Library,
} from "lucide-react";

import "./home.css";

function Home() {
  return (
    <div className="home-page">
      <section className="hero-section">
        <div className="hero-glow hero-glow-one" />
        <div className="hero-glow hero-glow-two" />

        <div className="hero-content">
          <motion.div
            className="hero-badge"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <Sparkles size={16} />
            <span>نسل جدید کتابخانه دیجیتال</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
          >
            دنیایی از دانش،
            <span> فراتر از مرزها</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3 }}
          >
            کتاب‌ها، مقالات و منابع علمی مورد نیازت را کشف کن.
            مسیر یادگیری تو از اینجا آغاز می‌شود.
          </motion.p>

          <motion.div
            className="hero-search"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.45 }}
          >
            <Search size={21} />
            <input
              type="text"
              placeholder="دنبال چه چیزی می‌گردی؟"
            />
            <button type="button">
              جست‌وجو
              <ArrowLeft size={17} />
            </button>
          </motion.div>

          <motion.div
            className="hero-features"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.65 }}
          >
            <div>
              <BookOpen size={17} />
              <span>منابع متنوع</span>
            </div>

            <div>
              <GraduationCap size={19} />
              <span>یادگیری هوشمند</span>
            </div>

            <div>
              <Library size={17} />
              <span>دسترسی آسان</span>
            </div>
          </motion.div>
        </div>

        <div className="hero-visual">
          <motion.div
            className="book-scene"
            initial={{ opacity: 0, scale: 0.8, rotate: -8 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            transition={{ duration: 1, delay: 0.2 }}
          >
            <motion.div
              className="book-cover book-cover-one"
              animate={{ y: [0, -13, 0], rotate: [-5, -2, -5] }}
              transition={{ duration: 5, repeat: Infinity }}
            >
              <span className="book-cover-label">THE ART OF</span>
              <strong>THINKING</strong>
              <span className="book-cover-decoration">✳</span>
            </motion.div>

            <motion.div
              className="book-cover book-cover-two"
              animate={{ y: [0, 12, 0], rotate: [7, 4, 7] }}
              transition={{ duration: 6, repeat: Infinity }}
            >
              <span className="book-cover-label">EXPLORE</span>
              <strong>THE<br />UNIVERSE</strong>
              <span className="book-cover-decoration">✦</span>
            </motion.div>

            <motion.div
              className="book-cover book-cover-three"
              animate={{ y: [0, -9, 0], rotate: [2, 5, 2] }}
              transition={{ duration: 4.5, repeat: Infinity }}
            >
              <span className="book-cover-label">CREATIVE</span>
              <strong>IDEAS</strong>
              <span className="book-cover-decoration">◈</span>
            </motion.div>
          </motion.div>

          <motion.div
            className="floating-info floating-info-top"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 4, repeat: Infinity }}
          >
            <Sparkles size={18} />
            <span>کشف دنیای تازه‌ای از دانش</span>
          </motion.div>

          <motion.div
            className="floating-info floating-info-bottom"
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 5, repeat: Infinity }}
          >
            <BookOpen size={19} />
            <span>هر صفحه، یک شروع تازه</span>
          </motion.div>
        </div>
      </section>
    </div>
  );
}

export default Home;
