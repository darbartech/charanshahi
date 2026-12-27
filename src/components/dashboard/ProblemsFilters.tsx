"use client";

import React from "react";
import { GroupBy, Job, Location, WorkType } from "./shared";

type Props = {
  isAdmin: boolean;
  search: string;
  setSearch: (v: string) => void;
  filterLocation: string;
  setFilterLocation: (v: string) => void;
  filterWorkType: string;
  setFilterWorkType: (v: string) => void;
  groupBy: GroupBy;
  setGroupBy: (v: GroupBy) => void;
  showFilters: boolean;
  setShowFilters: React.Dispatch<React.SetStateAction<boolean>>;
  locations: Location[];
  workTypes: WorkType[];
  jobs: Job[];
  onAddJob: () => void;
};

export default function ProblemsFilters({
  isAdmin, search, setSearch, filterLocation, setFilterLocation, filterWorkType, setFilterWorkType,
  groupBy, setGroupBy, showFilters, setShowFilters, locations, workTypes, jobs, onAddJob,
}: Props) {
  const activeCount = (filterLocation !== "all" ? 1 : 0) + (filterWorkType !== "all" ? 1 : 0) + (groupBy !== "location" ? 1 : 0);
  return (
    <div className="panel">
      <div className="toolbar toolbar-main">
        <div className="field field-search">
          <label htmlFor="search">खोज</label>
          <input id="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="विवरण, स्थान, सामान..." />
        </div>
        {isAdmin && (
          <div className="field field-add">
            <label>&nbsp;</label>
            <button className="btn btn-primary" type="button" onClick={onAddJob}>+ समस्या थप्नुहोस्</button>
          </div>
        )}
        <div className="field field-filter-toggle">
          <label>&nbsp;</label>
          <button type="button" className="btn" onClick={() => setShowFilters(v => !v)} aria-expanded={showFilters} aria-controls="extra-filters">
            फिल्टर{activeCount > 0 ? ` (${activeCount})` : ""}
          </button>
        </div>
      </div>
      <div id="extra-filters" className={`toolbar toolbar-extra ${showFilters ? "open" : ""}`}>
        <div className="field">
          <label htmlFor="filterLocation">स्थान</label>
          <select id="filterLocation" value={filterLocation} onChange={(e) => setFilterLocation(e.target.value)}>
            <option value="all">सबै स्थान</option>
            {locations.filter(l => l.active || jobs.some(j => j.locationId === l.id)).map(l => (
              <option key={l.id} value={String(l.id)}>{l.name}{!l.active ? " (निष्क्रिय)" : ""}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="filterWorkType">कामको प्रकार</label>
          <select id="filterWorkType" value={filterWorkType} onChange={(e) => setFilterWorkType(e.target.value)}>
            <option value="all">सबै प्रकार</option>
            {workTypes.filter(w => w.active || jobs.some(j => j.workTypeId === w.id)).map(w => (
              <option key={w.id} value={String(w.id)}>{w.name}{!w.active ? " (निष्क्रिय)" : ""}</option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="groupBy">समूह</label>
          <select id="groupBy" value={groupBy} onChange={(e) => setGroupBy(e.target.value as GroupBy)}>
            <option value="location">स्थान अनुसार</option>
            <option value="workType">कामको प्रकार अनुसार</option>
            <option value="newest">नयाँ पहिले</option>
          </select>
        </div>
      </div>
    </div>
  );
}
