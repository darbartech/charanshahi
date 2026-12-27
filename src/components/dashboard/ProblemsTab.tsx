"use client";

import React from "react";
import JobRow from "./JobRow";
import ProblemsFilters from "./ProblemsFilters";
import StatsStrip from "./StatsStrip";
import { GroupBy, Job, Location, StatusFilter, WorkType } from "./shared";

type Group = { key: string; label: string; jobs: Job[] };

type Props = {
  isAdmin: boolean;
  stats: { total: number; pending: number; progress: number; stopped: number; done: number };
  filterStatus: StatusFilter;
  setFilterStatus: (s: StatusFilter) => void;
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
  groupedJobs: Group[];
  saving: boolean;
  onAddJob: () => void;
  onViewReason: (job: Job) => void;
  onComplete: (job: Job) => void;
  onRestart: (job: Job) => void;
  onReason: (job: Job) => void;
  onEdit: (job: Job) => void;
  onDelete: (job: Job) => void;
};

export default function ProblemsTab(p: Props) {
  return (
    <section id="panel-problems" role="tabpanel" aria-labelledby="tab-problems">
      <StatsStrip stats={p.stats} filterStatus={p.filterStatus} setFilterStatus={p.setFilterStatus} />
      <ProblemsFilters
        isAdmin={p.isAdmin}
        search={p.search} setSearch={p.setSearch}
        filterLocation={p.filterLocation} setFilterLocation={p.setFilterLocation}
        filterWorkType={p.filterWorkType} setFilterWorkType={p.setFilterWorkType}
        groupBy={p.groupBy} setGroupBy={p.setGroupBy}
        showFilters={p.showFilters} setShowFilters={p.setShowFilters}
        locations={p.locations} workTypes={p.workTypes} jobs={p.jobs}
        onAddJob={p.onAddJob}
      />
      {p.groupedJobs.length === 0 ? (
        <div className="panel"><div className="empty">कुनै समस्या भेटिएन।</div></div>
      ) : p.groupedJobs.map(group => (
        <div key={group.key} className="group">
          <div className="group-header">
            <h3>{group.label}</h3>
            <span className="group-count">{group.jobs.length}</span>
          </div>
          <div className="job-list">
            {group.jobs.map(job => (
              <JobRow
                key={job.id}
                job={job}
                groupBy={p.groupBy}
                isAdmin={p.isAdmin}
                saving={p.saving}
                onViewReason={p.onViewReason}
                onComplete={p.onComplete}
                onRestart={p.onRestart}
                onReason={p.onReason}
                onEdit={p.onEdit}
                onDelete={p.onDelete}
              />
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
