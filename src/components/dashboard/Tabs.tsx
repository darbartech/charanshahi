"use client";

import React from "react";
import { TABS, TabKey } from "./shared";

type Props = {
  isAdmin: boolean;
  tab: TabKey;
  setTab: (tab: TabKey) => void;
  tabRefs: React.MutableRefObject<Record<string, HTMLButtonElement | null>>;
};

export default function Tabs({ isAdmin, tab, setTab, tabRefs }: Props) {
  const visible = isAdmin ? TABS : TABS.filter(t => ["problems", "summary", "materials"].includes(t.key));
  return (
    <div className="tabs" role="tablist" aria-label="मुख्य ट्याबहरू">
      {visible.map(t => (
        <button
          key={t.key}
          ref={(el) => { tabRefs.current[t.key] = el; }}
          role="tab"
          aria-selected={tab === t.key}
          aria-controls={`panel-${t.key}`}
          id={`tab-${t.key}`}
          tabIndex={tab === t.key ? 0 : -1}
          className={`tab-btn ${tab === t.key ? "active" : ""}`}
          onClick={() => setTab(t.key)}
          onKeyDown={(e) => {
            const idx = visible.findIndex(x => x.key === t.key);
            if (e.key === "ArrowRight") {
              const next = visible[(idx + 1) % visible.length];
              setTab(next.key);
              tabRefs.current[next.key]?.focus();
            }
            if (e.key === "ArrowLeft") {
              const prev = visible[(idx - 1 + visible.length) % visible.length];
              setTab(prev.key);
              tabRefs.current[prev.key]?.focus();
            }
          }}
          type="button"
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
