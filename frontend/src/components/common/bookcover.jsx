import { useState } from "react";
import { BookOpen } from "lucide-react";
import "./bookcover.css";

function BookCover({
  src,
  alt = "جلد کتاب",
  className = "",
}) {
  const [imageError, setImageError] = useState(false);

  const hasImage = Boolean(src) && !imageError;

  return (
    <div
      className={`book3d-stage ${className}`.trim()}
      role="img"
      aria-label={alt}
      tabIndex={0}
    >
      {/* بدنه و کاغذهای ثابت کتاب */}
      <div className="book3d-pages">
        <div className="book3d-page-edge" />
      </div>

      {/* جلد جلویی متحرک */}
      <div className="book3d-front">
        {hasImage ? (
          <img
            src={src}
            alt=""
            draggable="false"
            onError={() => setImageError(true)}
          />
        ) : (
          <div className="book3d-placeholder">
            <BookOpen size={54} strokeWidth={1.4} />
            <span>Digital Library</span>
          </div>
        )}

        <div className="book3d-spine" />
        <div className="book3d-surface" />
      </div>
    </div>
  );
}

export default BookCover;