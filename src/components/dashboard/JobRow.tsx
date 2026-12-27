"use client";

import React from "react";
import { fmtDate, GroupBy, Job, statusBadge } from "./shared";

type Props = {
  job: Job;
  groupBy: GroupBy;
  isAdmin: boolean;
  saving: boolean;
  onViewReason: (job: Job) => void;
  onComplete: (job: Job) => void;
  onRestart: (job: Job) => void;
  onReason: (job: Job) => void;
  onEdit: (job: Job) => void;
  onDelete: (job: Job) => void;
};

export default function JobRow({ job, groupBy, isAdmin, saving, onViewReason, onComplete, onRestart, onReason, onEdit, onDelete }: Props) {
  const statusClass =
    job.status === "सम्पन्न" ? "status-done" :
    job.status === "काम हुँदै" ? "status-progress" :
    job.status === "रोकिएको" ? "status-stopped" : "status-pending";

  return (
    <article className={`job-row job-card ${statusClass}`}>
      <div className="job-row-main">
        <p className="job-title">{job.description}</p>
        <div className="job-meta">
          {groupBy !== "location" && <span>{job.location?.name || "-"}</span>}
          <span>{job.workType?.name || "-"}</span>
          <span>दर्ता: {fmtDate(job.registeredDate)}</span>
          {job.completedDate && <span>सम्पन्न: {fmtDate(job.completedDate)}</span>}
        </div>
        {job.materials && job.materials.length > 0 && (
          <div className="materials">
            <div className="materials-title">सामान</div>
            <ul className="material-list">
              {job.materials.map((m, i) => (
                <li key={i}>{m.name}{m.quantity ? ` - ${m.quantity}` : ""}{m.unit ? ` ${m.unit}` : ""}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="job-row-status">{statusBadge(job.status)}</div>
      <div className="job-row-actions">
        {job.status === "रोकिएको" && (
          <button type="button" className="btn btn-small" onClick={() => onViewReason(job)}>रोकिएको कारण हेर्नुहोस्</button>
        )}
        {isAdmin && job.status !== "सम्पन्न" && (
          <button type="button" className="btn btn-small" onClick={() => onComplete(job)} disabled={saving}>✓ काम सम्पन्न भयो</button>
        )}
        {isAdmin && job.status === "रोकिएको" && (
          <button type="button" className="btn btn-small" onClick={() => onRestart(job)} disabled={saving}>फेरि सुरु गर्नुहोस्</button>
        )}
        {isAdmin && (
          <details className="action-menu">
            <summary className="btn btn-small">थप कार्य</summary>
            <div className="action-menu-list">
              {job.status !== "सम्पन्न" && job.status !== "रोकिएको" && (
                <button type="button" className="action-menu-item" onClick={(e) => { (e.currentTarget.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open"); onReason(job); }}>रोकिएको कारण</button>
              )}
              <button type="button" className="action-menu-item" onClick={(e) => { (e.currentTarget.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open"); onEdit(job); }}>सम्पादन</button>
              <button type="button" className="action-menu-item danger" onClick={(e) => { (e.currentTarget.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open"); onDelete(job); }}>मेट्नुहोस्</button>
            </div>
          </details>
        )}
      </div>
    </article>
  );
}
