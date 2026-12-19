import "./libraryanimation.css";

function LibraryAnimation() {
  return (
    <div className="library-art" aria-hidden="true">
      <div className="art-left-cluster">
        <div className="art-orbit orbit-one" />
        <div className="art-orbit orbit-two" />

        <div className="art-ring ring-one" />
        <div className="art-ring ring-two" />

        <span className="art-star star-one">✦</span>
        <span className="art-star star-two">✧</span>
        <span className="art-star star-three">✦</span>
        <span className="art-sparkle sparkle-one">✧</span>
        <span className="art-sparkle sparkle-two">✳</span>

        <div className="art-book book-purple">
          <div className="book-pages" />
          <div className="book-spine" />
          <div className="book-front">
            <span className="book-small-title">THE MAGIC OF</span>
            <strong>IDEAS</strong>
            <span className="book-symbol">✳</span>
            <span className="book-author">A WORLD OF STORIES</span>
          </div>
        </div>

        <div className="art-book book-blue">
          <div className="book-pages" />
          <div className="book-spine" />
          <div className="book-front">
            <span className="book-small-title">EXPLORE</span>
            <strong>THE<br />WORLD</strong>
            <span className="book-symbol">✧</span>
          </div>
        </div>

        <div className="art-book book-cream">
          <div className="book-pages" />
          <div className="book-spine" />
          <div className="book-front">
            <span className="book-small-title">LITTLE</span>
            <strong>WONDERS</strong>
            <span className="book-symbol">☼</span>
          </div>
        </div>

        <div className="art-orbit-dot dot-one" />
        <div className="art-orbit-dot dot-two" />
        <div className="art-orbit-dot dot-three" />
      </div>

      <div className="art-right-cluster">
        <div className="right-orbit right-orbit-one" />
        <div className="right-orbit right-orbit-two" />

        <div className="art-book book-lilac">
          <div className="book-pages" />
          <div className="book-spine" />
          <div className="book-front">
            <span className="book-small-title">DREAM BIG</span>
            <strong>BEYOND</strong>
            <span className="book-symbol">✧</span>
            <span className="book-author">DISCOVER MORE</span>
          </div>
        </div>

        <div className="art-book book-teal">
          <div className="book-pages" />
          <div className="book-spine" />
          <div className="book-front">
            <span className="book-small-title">NEW IDEAS</span>
            <strong>CREATE</strong>
            <span className="book-symbol">✳</span>
          </div>
        </div>

        <div className="art-book book-rose">
          <div className="book-pages" />
          <div className="book-spine" />
          <div className="book-front">
            <span className="book-small-title">OPEN YOUR</span>
            <strong>MIND</strong>
            <span className="book-symbol">☼</span>
          </div>
        </div>

        <span className="right-star right-star-one">✦</span>
        <span className="right-star right-star-two">✧</span>
        <span className="right-star right-star-three">✳</span>

        <div className="right-dot right-dot-one" />
        <div className="right-dot right-dot-two" />
      </div>

      <div className="ambient-stars">
        <span className="ambient-star ambient-1">✦</span>
        <span className="ambient-star ambient-2">✧</span>
        <span className="ambient-star ambient-3">✦</span>
        <span className="ambient-star ambient-4">✳</span>
        <span className="ambient-star ambient-5">✧</span>
        <span className="ambient-star ambient-6">✦</span>
        <span className="ambient-star ambient-7">✧</span>
        <span className="ambient-star ambient-8">✦</span>
        <span className="ambient-star ambient-9">✳</span>
        <span className="ambient-star ambient-10">✧</span>
        <span className="ambient-star ambient-11">✦</span>
        <span className="ambient-star ambient-12">✧</span>
      </div>
    </div>
  );
}

export default LibraryAnimation;