"use client";

import React from "react";
import { StatusFilter } from "./shared";

type Props = {
  stats: { total: number; pending: number; progress: number; stopped: number; done: number };
  filterStatus: StatusFilter;
  setFilterStatus: (s: StatusFilter) => void;
};

export default function StatsStrip({ stats, filterStatus, setFilterStatus }: Props) {
  return (
    <div className="stats-strip" aria-label="स्थिति सारांश">
      <button type="button" className={`stat-item ${filterStatus === "all" ? "active" : ""}`} onClick={() => setFilterStatus("all")} aria-pressed={filterStatus === "all"}>
        <span className="label">जम्मा</span>
        <span className="value">{stats.total}</span>
      </button>
      <button type="button" className={`stat-item pending ${filterStatus === "बाँकी" ? "active" : ""}`} onClick={() => setFilterStatus("बाँकी")} aria-pressed={filterStatus === "बाँकी"}>
        <span className="label">बाँकी</span>
        <span className="value">{stats.pending}</span>
      </button>
      <button type="button" className={`stat-item info ${filterStatus === "काम हुँदै" ? "active" : ""}`} onClick={() => setFilterStatus("काम हुँदै")} aria-pressed={filterStatus === "काम हुँदै"}>
        <span className="label">काम हुँदै</span>
        <span className="value">{stats.progress}</span>
      </button>
      <button type="button" className={`stat-item warn ${filterStatus === "रोकिएको" ? "active" : ""}`} onClick={() => setFilterStatus("रोकिएको")} aria-pressed={filterStatus === "रोकिएको"}>
        <span className="label">रोकिएको</span>
        <span className="value">{stats.stopped}</span>
      </button>
      <button type="button" className={`stat-item success ${filterStatus === "सम्पन्न" ? "active" : ""}`} onClick={() => setFilterStatus("सम्पन्न")} aria-pressed={filterStatus === "सम्पन्न"}>
        <span className="label">सम्पन्न</span>
        <span className="value">{stats.done}</span>
      </button>
    </div>
  );
}
