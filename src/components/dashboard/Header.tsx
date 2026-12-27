"use client";

import type { CSSProperties } from "react";

type Props = {
  isAdmin: boolean;
  bannerSrc: string;
  theme: string;
  toggleTheme: () => void;
  logout: () => void;
  done: number;
  total: number;
};

export default function Header({ isAdmin, bannerSrc, theme, toggleTheme, logout, done, total }: Props) {
  const progressPct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <header
      className="header"
      style={{ "--header-banner": `url("${bannerSrc}")` } as CSSProperties}
    >
      <div className="header-banner">
        <div className="header-copy">
          <div className="header-top">
            <h1>होटल मर्मत व्यवस्थापन</h1>
            <div className="header-actions">
              <button className="icon-btn" onClick={toggleTheme} type="button" aria-label="थिम परिवर्तन">
                {theme === "dark" ? "उज्यालो" : "अँध्यारो"}
              </button>
              {isAdmin ? (
                <button className="icon-btn" onClick={logout} type="button">लगआउट</button>
              ) : (
                <a className="icon-btn" href="/login">एडमिन लगइन</a>
              )}
            </div>
          </div>
          <p className="header-sub">एक होटल र बैंक्वेटको मर्मत ट्र्याकर</p>
          <div className="progress-wrap" aria-label="प्रगति">
            <div className="progress-meta">
              <span>सम्पन्न {done} / {total}</span>
              <span>{progressPct}%</span>
            </div>
            <div className="progress-track">
              <div className="progress-bar" style={{ width: `${progressPct}%` }} />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
