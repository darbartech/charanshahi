"use client";

import React, { FormEvent } from "react";
import Dialog from "./Dialog";
import {
  fmtDate, JOB_FORM_EMPTY, Job, Location, Material, STOP_REASONS,
  STATUS_OPTIONS, WorkType,
} from "./shared";

export type JobFormState = ReturnType<typeof JOB_FORM_EMPTY>;
export type ConfirmState = { title: string; message: string; onConfirm: () => void };

type Props = {
  jobModal: { mode: "add" | "edit"; job?: Job } | null;
  jobForm: JobFormState;
  updateJobForm: <K extends keyof JobFormState>(key: K, value: JobFormState[K]) => void;
  updateMaterial: (i: number, field: keyof Material, value: string) => void;
  addMaterial: () => void;
  removeMaterial: (i: number) => void;
  saveJob: (e: FormEvent) => void;
  saving: boolean;
  formError: string;
  conflictJob: Job | null;
  onLoadConflict: () => void;
  onCloseJob: () => void;
  locations: Location[];
  workTypes: WorkType[];

  reasonModal: { job: Job } | null;
  reasonChoice: string;
  setReasonChoice: (v: string) => void;
  reasonText: string;
  setReasonText: (v: string) => void;
  submitReason: (e: FormEvent) => void;
  onCloseReason: () => void;

  viewReasonJob: Job | null;
  onCloseViewReason: () => void;

  confirm: ConfirmState | null;
  onCloseConfirm: () => void;
};

export default function Dialogs(p: Props) {
  return (
    <>
      {p.jobModal && (
        <Dialog title={p.jobModal.mode === "edit" ? "समस्या सम्पादन" : "नयाँ समस्या थप्नुहोस्"} onClose={p.onCloseJob}>
          <form onSubmit={p.saveJob}>
            <div className="modal-body">
              {p.formError && <div className="notice notice-error" role="alert">{p.formError}</div>}
              {p.conflictJob && (
                <div className="notice notice-warn">
                  यो रेकर्ड अरूले परिवर्तन गरेको छ। तपाईंले भरेको विवरण सुरक्षित छ। चाहनुहुन्छ भने "नयाँ डाटा लोड गर्नुहोस्" थिचेर हेर्नुहोस्, वा फेरि सेभ प्रयास गर्नुहोस्।
                  <div style={{ marginTop: 8 }}>
                    <button type="button" className="btn btn-small" onClick={p.onLoadConflict}>नयाँ डाटा लोड गर्नुहोस्</button>
                  </div>
                </div>
              )}
              <div className="form-grid">
                <div className="field">
                  <label htmlFor="jobLocation">स्थान</label>
                  <select id="jobLocation" value={p.jobForm.locationId} onChange={(e) => p.updateJobForm("locationId", e.target.value)} required>
                    <option value="">छान्नुहोस्</option>
                    {p.locations.filter(l => l.active || String(l.id) === p.jobForm.locationId).map(l => <option key={l.id} value={String(l.id)}>{l.name}</option>)}
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="jobWorkType">कामको प्रकार</label>
                  <select id="jobWorkType" value={p.jobForm.workTypeId} onChange={(e) => p.updateJobForm("workTypeId", e.target.value)} required>
                    <option value="">छान्नुहोस्</option>
                    {p.workTypes.filter(w => w.active || String(w.id) === p.jobForm.workTypeId).map(w => <option key={w.id} value={String(w.id)}>{w.name}</option>)}
                  </select>
                </div>
                <div className="field full">
                  <label htmlFor="jobDesc">विवरण</label>
                  <textarea id="jobDesc" value={p.jobForm.description} onChange={(e) => p.updateJobForm("description", e.target.value)} required />
                </div>
                <div className="field">
                  <label htmlFor="jobRegDate">दर्ता मिति</label>
                  <input id="jobRegDate" type="date" value={p.jobForm.registeredDate} onChange={(e) => p.updateJobForm("registeredDate", e.target.value)} required />
                </div>
                <div className="field">
                  <label htmlFor="jobStatus">स्थिति</label>
                  <select id="jobStatus" value={p.jobForm.status} onChange={(e) => p.updateJobForm("status", e.target.value as Job["status"])}>
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                {p.jobForm.status === "रोकिएको" && (
                  <>
                    <div className="field full">
                      <label htmlFor="jobStoppedReason">रोकिएको कारण</label>
                      <input id="jobStoppedReason" value={p.jobForm.stoppedReason} onChange={(e) => p.updateJobForm("stoppedReason", e.target.value)} placeholder="कारण लेख्नुहोस्" />
                    </div>
                    <div className="field">
                      <label htmlFor="jobStoppedDate">रोकिएको मिति</label>
                      <input id="jobStoppedDate" type="date" value={p.jobForm.stoppedDate} onChange={(e) => p.updateJobForm("stoppedDate", e.target.value)} />
                    </div>
                  </>
                )}
                {p.jobForm.status === "सम्पन्न" && (
                  <div className="field">
                    <label htmlFor="jobCompletedDate">सम्पन्न मिति</label>
                    <input id="jobCompletedDate" type="date" value={p.jobForm.completedDate} onChange={(e) => p.updateJobForm("completedDate", e.target.value)} />
                  </div>
                )}
                <div className="field full">
                  <label>सामानहरू</label>
                  <div className="materials-editor">
                    {p.jobForm.materials.map((m, i) => (
                      <div className="material-row" key={i}>
                        <input placeholder="सामानको नाम" value={m.name} onChange={(e) => p.updateMaterial(i, "name", e.target.value)} />
                        <input placeholder="मात्रा" value={m.quantity} onChange={(e) => p.updateMaterial(i, "quantity", e.target.value)} />
                        <input placeholder="एकाइ" value={m.unit} onChange={(e) => p.updateMaterial(i, "unit", e.target.value)} />
                        <button type="button" className="btn btn-small btn-danger" onClick={() => p.removeMaterial(i)}>हटाउनुहोस्</button>
                      </div>
                    ))}
                    <div>
                      <button type="button" className="btn btn-small" onClick={p.addMaterial}>+ सामान थप्नुहोस्</button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn" onClick={p.onCloseJob} disabled={p.saving}>रद्द गर्नुहोस्</button>
              <button type="submit" className="btn btn-primary" disabled={p.saving}>{p.saving ? "सेभ हुँदै..." : "सेभ गर्नुहोस्"}</button>
            </div>
          </form>
        </Dialog>
      )}

      {p.reasonModal && (
        <Dialog title="काम रोकिएको कारण" onClose={p.onCloseReason} maxWidth={560}>
          <form onSubmit={p.submitReason}>
            <div className="modal-body">
              {p.formError && <div className="notice notice-error" role="alert">{p.formError}</div>}
              <p className="muted" style={{ marginTop: 0 }}>तयार कारण छान्नुहोस् वा आफैं लेख्नुहोस्।</p>
              <div className="reason-list">
                {STOP_REASONS.map(r => (
                  <button
                    key={r}
                    type="button"
                    className={`reason-chip ${p.reasonChoice === r && !p.reasonText ? "selected" : ""}`}
                    onClick={() => { p.setReasonChoice(r); p.setReasonText(""); }}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <div className="field">
                <label htmlFor="reasonText">अन्य कारण (खुला पाठ)</label>
                <textarea id="reasonText" value={p.reasonText} onChange={(e) => { p.setReasonText(e.target.value); if (e.target.value.trim()) p.setReasonChoice(""); }} placeholder="कारण लेख्नुहोस्..." />
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn" onClick={p.onCloseReason} disabled={p.saving}>रद्द गर्नुहोस्</button>
              <button type="submit" className="btn btn-primary" disabled={p.saving}>{p.saving ? "सेभ हुँदै..." : "सेभ गर्नुहोस्"}</button>
            </div>
          </form>
        </Dialog>
      )}

      {p.viewReasonJob && (
        <Dialog title="रोकिएको कारण" onClose={p.onCloseViewReason} maxWidth={520}>
          <div className="modal-body">
            <p><strong>काम:</strong> {p.viewReasonJob.description}</p>
            <p><strong>कारण:</strong> {p.viewReasonJob.stoppedReason || "-"}</p>
            <p><strong>रोकिएको मिति:</strong> {fmtDate(p.viewReasonJob.stoppedDate)}</p>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn" onClick={p.onCloseViewReason}>बन्द</button>
          </div>
        </Dialog>
      )}

      {p.confirm && (
        <Dialog title={p.confirm.title} onClose={p.onCloseConfirm} maxWidth={460}>
          <div className="modal-body">
            <p style={{ margin: 0 }}>{p.confirm.message}</p>
          </div>
          <div className="modal-footer">
            <button type="button" className="btn" onClick={p.onCloseConfirm}>रद्द गर्नुहोस्</button>
            <button type="button" className="btn btn-danger" onClick={() => { const fn = p.confirm!.onConfirm; p.onCloseConfirm(); fn(); }}>मेट्नुहोस्</button>
          </div>
        </Dialog>
      )}
    </>
  );
}
