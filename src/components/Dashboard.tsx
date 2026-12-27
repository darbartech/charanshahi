"use client";

import React, { FormEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import PdfViewer from "./PdfViewer";
import Dialogs, { ConfirmState, JobFormState } from "./dashboard/Dialogs";
import Header from "./dashboard/Header";
import MaterialsTab from "./dashboard/MaterialsTab";
import ProblemsTab from "./dashboard/ProblemsTab";
import QuotationsTab, { QuoteForm } from "./dashboard/QuotationsTab";
import SettingsTab, { SettingKind } from "./dashboard/SettingsTab";
import SummaryTab from "./dashboard/SummaryTab";
import Tabs from "./dashboard/Tabs";
import {
  api, GroupBy, JOB_FORM_EMPTY, Job, Location, Material, mergeMaterialsForJobs,
  Quotation, QuotationCategory, StatusFilter, STOP_REASONS, TabKey, todayKathmandu, WorkType,
} from "./dashboard/shared";

export default function Dashboard({ isAdmin, bannerSrc }: { isAdmin: boolean; bannerSrc: string }) {
  const [tab, setTab] = useState<TabKey>("problems");
  const [jobs, setJobs] = useState<Job[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [workTypes, setWorkTypes] = useState<WorkType[]>([]);
  const [categories, setCategories] = useState<QuotationCategory[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // filters
  const [filterLocation, setFilterLocation] = useState<string>("all");
  const [filterWorkType, setFilterWorkType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<StatusFilter>("all");
  const [showFilters, setShowFilters] = useState(false);
  const [pdfViewer, setPdfViewer] = useState<{ url: string; title: string } | null>(null);
  const [search, setSearch] = useState("");
  const [groupBy, setGroupBy] = useState<GroupBy>("location");

  // modals / forms
  const [jobModal, setJobModal] = useState<{ mode: "add" | "edit"; job?: Job } | null>(null);
  const [reasonModal, setReasonModal] = useState<{ job: Job } | null>(null);
  const [viewReasonJob, setViewReasonJob] = useState<Job | null>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [conflictJob, setConflictJob] = useState<Job | null>(null);
  const [jobForm, setJobForm] = useState<JobFormState>(JOB_FORM_EMPTY());
  const [reasonChoice, setReasonChoice] = useState("");
  const [reasonText, setReasonText] = useState("");

  // quotation form / filters
  const [qForm, setQForm] = useState<QuoteForm>({ categoryId: "", locationIds: [], file: null, uploading: false, error: "" });
  const [qFilterCategory, setQFilterCategory] = useState("all");
  const [qSearch, setQSearch] = useState("");

  // settings forms
  const [newLocation, setNewLocation] = useState("");
  const [newWorkType, setNewWorkType] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [settingsBusy, setSettingsBusy] = useState("");

  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [sessionExpired, setSessionExpired] = useState(false);
  const [theme, setTheme] = useState<string>("light");

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const [j, l, w] = await Promise.all([
        api<Job[]>("/api/jobs"),
        api<Location[]>("/api/locations"),
        api<WorkType[]>("/api/work-types"),
      ]);
      setJobs(j);
      setLocations(l);
      setWorkTypes(w);
      if (isAdmin) {
        const [c, q] = await Promise.all([
          api<QuotationCategory[]>("/api/quotation-categories"),
          api<Quotation[]>("/api/quotations"),
        ]);
        setCategories(c);
        setQuotations(q);
      } else {
        setCategories([]);
        setQuotations([]);
      }
      setError("");
    } catch (e: any) {
      if (e?.status === 401) {
        if (isAdmin) setSessionExpired(true);
        return;
      }
      setError(e?.message || "डाटा लोड गर्न सकिएन।");
    } finally {
      if (!silent) setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => { loadAll(); }, [loadAll]);
  useEffect(() => { if (!isAdmin && (tab === "quotations" || tab === "settings")) setTab("problems"); }, [isAdmin, tab]);
  useEffect(() => {
    const onFocus = () => { loadAll(true); };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [loadAll]);

  // dark mode
  useEffect(() => {
    const saved = localStorage.getItem("hm_theme");
    const initial = saved || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    setTheme(initial);
    document.documentElement.setAttribute("data-theme", initial);
  }, []);
  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    localStorage.setItem("hm_theme", next);
    document.documentElement.setAttribute("data-theme", next);
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/";
  }

  const filteredJobs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((job) => {
      if (filterLocation !== "all" && String(job.locationId) !== filterLocation) return false;
      if (filterWorkType !== "all" && String(job.workTypeId) !== filterWorkType) return false;
      if (filterStatus !== "all" && job.status !== filterStatus) return false;
      if (q) {
        const hay = [
          job.description,
          job.location?.name || "",
          job.workType?.name || "",
          job.status,
          job.stoppedReason || "",
          ...(job.materials || []).map(m => `${m.name} ${m.quantity} ${m.unit}`),
        ].join(" ").toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [jobs, filterLocation, filterWorkType, filterStatus, search]);

  const stats = useMemo(() => ({
    total: jobs.length,
    done: jobs.filter(j => j.status === "सम्पन्न").length,
    pending: jobs.filter(j => j.status === "बाँकी").length,
    progress: jobs.filter(j => j.status === "काम हुँदै").length,
    stopped: jobs.filter(j => j.status === "रोकिएको").length,
  }), [jobs]);

  const filteredStats = useMemo(() => ({
    total: filteredJobs.length,
    done: filteredJobs.filter(j => j.status === "सम्पन्न").length,
    pending: filteredJobs.filter(j => j.status === "बाँकी").length,
    progress: filteredJobs.filter(j => j.status === "काम हुँदै").length,
    stopped: filteredJobs.filter(j => j.status === "रोकिएको").length,
  }), [filteredJobs]);

  const groupedJobs = useMemo(() => {
    const list = [...filteredJobs];
    if (groupBy === "newest") {
      list.sort((a, b) => (b.registeredDate || "").localeCompare(a.registeredDate || "") || b.id - a.id);
      return [{ key: "all", label: "नयाँ देखि पुरानो", jobs: list }];
    }
    const map = new Map<string, { label: string; jobs: Job[]; sort: number }>();
    for (const job of list) {
      const key = groupBy === "location" ? String(job.locationId) : String(job.workTypeId);
      const label = groupBy === "location" ? (job.location?.name || "स्थान") : (job.workType?.name || "कामको प्रकार");
      const sort = groupBy === "location"
        ? (locations.find(l => l.id === job.locationId)?.sortOrder ?? 9999)
        : (workTypes.find(w => w.id === job.workTypeId)?.sortOrder ?? 9999);
      if (!map.has(key)) map.set(key, { label, jobs: [], sort });
      map.get(key)!.jobs.push(job);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[1].sort - b[1].sort || a[1].label.localeCompare(b[1].label))
      .map(([key, v]) => ({ key, label: v.label, jobs: v.jobs }));
  }, [filteredJobs, groupBy, locations, workTypes]);

  const materialRows = useMemo(() => {
    const unfinished = filteredJobs.filter(j => j.status !== "सम्पन्न");
    return mergeMaterialsForJobs(unfinished).sort((a, b) => a.name.localeCompare(b.name));
  }, [filteredJobs]);

  function openAddJob() {
    setFormError("");
    setConflictJob(null);
    setJobForm(JOB_FORM_EMPTY());
    setJobModal({ mode: "add" });
  }
  function openEditJob(job: Job) {
    setFormError("");
    setConflictJob(null);
    setJobForm({
      locationId: String(job.locationId),
      workTypeId: String(job.workTypeId),
      description: job.description,
      registeredDate: job.registeredDate,
      status: job.status,
      stoppedReason: job.stoppedReason || "",
      stoppedDate: job.stoppedDate || "",
      completedDate: job.completedDate || "",
      materials: (job.materials || []).map(m => ({ name: m.name, quantity: m.quantity || "", unit: m.unit || "" })),
    });
    setJobModal({ mode: "edit", job });
  }
  function updateJobForm<K extends keyof JobFormState>(key: K, value: JobFormState[K]) {
    setJobForm(prev => ({ ...prev, [key]: value }));
  }
  function updateMaterial(i: number, field: keyof Material, value: string) {
    setJobForm(prev => {
      const materials = [...prev.materials];
      materials[i] = { ...materials[i], [field]: value };
      return { ...prev, materials };
    });
  }
  function addMaterial() {
    setJobForm(prev => ({ ...prev, materials: [...prev.materials, { name: "", quantity: "", unit: "" }] }));
  }
  function removeMaterial(i: number) {
    setJobForm(prev => ({ ...prev, materials: prev.materials.filter((_, idx) => idx !== i) }));
  }

  async function saveJob(e: FormEvent) {
    e.preventDefault();
    setFormError("");
    setSaving(true);
    try {
      const payload: any = {
        locationId: Number(jobForm.locationId),
        workTypeId: Number(jobForm.workTypeId),
        description: jobForm.description,
        registeredDate: jobForm.registeredDate,
        status: jobForm.status,
        stoppedReason: jobForm.stoppedReason,
        stoppedDate: jobForm.stoppedDate,
        completedDate: jobForm.completedDate,
        materials: jobForm.materials,
      };
      if (jobModal?.mode === "edit" && jobModal.job) {
        payload.expectedUpdatedAt = jobModal.job.updatedAt;
        await api(`/api/jobs/${jobModal.job.id}`, { method: "PUT", body: JSON.stringify(payload) });
        setNotice("काम विवरण अद्यावधिक भयो।");
      } else {
        await api("/api/jobs", { method: "POST", body: JSON.stringify(payload) });
        setNotice("नयाँ समस्या थपियो।");
      }
      setJobModal(null);
      setConflictJob(null);
      await loadAll(true);
    } catch (err: any) {
      if (err?.status === 401) { setSessionExpired(true); setFormError("सत्र सकियो। कृपया फेरि लगइन गर्नुहोस्।"); return; }
      if (err?.status === 409) {
        setFormError(err.message || "रेकर्ड परिवर्तन भइसकेको छ।");
        if (jobModal?.job) setConflictJob(jobModal.job);
      } else {
        setFormError(err?.message || "सेभ हुन सकेन।");
      }
      // keep form values
    } finally {
      setSaving(false);
    }
  }

  function requestDeleteJob(job: Job) {
    setConfirm({
      title: "समस्या मेट्नुहोस्",
      message: `"${job.description}" मेटाउने हो? यो कार्य उल्टाउन सकिँदैन।`,
      onConfirm: () => { void deleteJob(job); },
    });
  }
  async function deleteJob(job: Job) {
    try {
      await api(`/api/jobs/${job.id}`, { method: "DELETE" });
      setNotice("समस्या मेटियो।");
      await loadAll(true);
    } catch (err: any) {
      if (err?.status === 401) { setSessionExpired(true); return; }
      setError(err?.message || "मेटाउन सकेन।");
    }
  }

  function openReasonModal(job: Job) {
    setFormError("");
    setReasonChoice(job.stoppedReason && STOP_REASONS.includes(job.stoppedReason) ? job.stoppedReason : "");
    setReasonText(job.stoppedReason && !STOP_REASONS.includes(job.stoppedReason) ? job.stoppedReason : (job.stoppedReason || ""));
    setReasonModal({ job });
  }

  async function submitReason(e: FormEvent) {
    e.preventDefault();
    if (!reasonModal) return;
    const reason = (reasonText || reasonChoice).trim();
    if (!reason) { setFormError("कारण आवश्यक छ।"); return; }
    setSaving(true);
    setFormError("");
    try {
      const job = reasonModal.job;
      await api(`/api/jobs/${job.id}`, {
        method: "PUT",
        body: JSON.stringify({
          locationId: job.locationId,
          workTypeId: job.workTypeId,
          description: job.description,
          registeredDate: job.registeredDate,
          status: "रोकिएको",
          stoppedReason: reason,
          stoppedDate: todayKathmandu(),
          completedDate: "",
          materials: (job.materials || []).map(m => ({ name: m.name, quantity: m.quantity || "", unit: m.unit || "" })),
          expectedUpdatedAt: job.updatedAt,
        }),
      });
      setReasonModal(null);
      setNotice("काम रोकिएको रूपमा सेभ भयो।");
      await loadAll(true);
    } catch (err: any) {
      if (err?.status === 401) { setSessionExpired(true); setFormError("सत्र सकियो। कृपया फेरि लगइन गर्नुहोस्।"); return; }
      setFormError(err?.message || "सेभ हुन सकेन।");
    } finally {
      setSaving(false);
    }
  }

  async function updateJobStatus(job: Job, status: "काम हुँदै" | "सम्पन्न", successMsg: string) {
    setSaving(true);
    setFormError("");
    try {
      await api(`/api/jobs/${job.id}`, {
        method: "PUT",
        body: JSON.stringify({
          locationId: job.locationId,
          workTypeId: job.workTypeId,
          description: job.description,
          registeredDate: job.registeredDate,
          status,
          stoppedReason: "",
          stoppedDate: "",
          completedDate: status === "सम्पन्न" ? todayKathmandu() : "",
          materials: (job.materials || []).map(m => ({ name: m.name, quantity: m.quantity || "", unit: m.unit || "" })),
          expectedUpdatedAt: job.updatedAt,
        }),
      });
      setNotice(successMsg);
      await loadAll(true);
    } catch (err: any) {
      if (err?.status === 401) { setSessionExpired(true); return; }
      setError(err?.status === 409 ? err.message : (err?.message || "अद्यावधिक हुन सकेन।"));
    } finally {
      setSaving(false);
    }
  }

  function toggleQuoteLocation(id: number) {
    setQForm(prev => ({ ...prev, locationIds: prev.locationIds.includes(id) ? prev.locationIds.filter(x => x !== id) : [...prev.locationIds, id] }));
  }

  async function handleQuoteUpload(e: FormEvent) {
    e.preventDefault();
    setQForm(p => ({ ...p, error: "" }));
    const file = qForm.file;
    if (!file) { setQForm(p => ({ ...p, error: "फाइल छान्नुहोस्।" })); return; }
    if (!qForm.categoryId) { setQForm(p => ({ ...p, error: "श्रेणी छान्नुहोस्।" })); return; }

    const allowed = ["application/pdf", "image/jpeg", "image/png", "image/webp", "image/gif"];
    let uploadFile = file;
    const nameLower = file.name.toLowerCase();
    const isHeic = nameLower.endsWith('.heic') || nameLower.endsWith('.heif') || file.type === 'image/heic' || file.type === 'image/heif';
    if (isHeic) {
      try {
        const bitmap = await createImageBitmap(file);
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('no ctx');
        ctx.drawImage(bitmap, 0, 0);
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.92));
        if (!blob) throw new Error('convert failed');
        uploadFile = new File([blob], file.name.replace(/.(heic|heif)$/i, '.jpg'), { type: 'image/jpeg' });
      } catch {
        setQForm(p => ({ ...p, error: "HEIC फाइललाई JPG मा बदल्न सकिएन। कृपया JPG/PNG/PDF अपलोड गर्नुहोस्।" }));
        return;
      }
    }

    if (!allowed.includes(uploadFile.type)) {
      setQForm(p => ({ ...p, error: "केवल PDF वा फोटो (JPG, PNG, WEBP, GIF) मात्र अपलोड गर्नुहोस्।" }));
      return;
    }

    setQForm(p => ({ ...p, uploading: true, error: "" }));
    try {
      const blob = await upload(uploadFile.name, uploadFile, {
        access: "private",
        handleUploadUrl: "/api/quotations/upload",
      });
      await api("/api/quotations", {
        method: "POST",
        body: JSON.stringify({
          categoryId: Number(qForm.categoryId),
          locationIds: qForm.locationIds,
          fileName: uploadFile.name,
          blobUrl: blob.url,
          blobPathname: blob.pathname,
          contentType: uploadFile.type || "application/octet-stream",
          size: uploadFile.size,
        }),
      });
      setQForm({ categoryId: "", locationIds: [], file: null, uploading: false, error: "" });
      const fileInput = document.getElementById('quote-file') as HTMLInputElement | null;
      if (fileInput) fileInput.value = '';
      setNotice("कोटेसन अपलोड भयो।");
      await loadAll(true);
    } catch (err: any) {
      if (err?.status === 401) { setSessionExpired(true); setQForm(p => ({ ...p, uploading: false, error: "सत्र सकियो। कृपया फेरि लगइन गर्नुहोस्।" })); return; }
      setQForm(p => ({ ...p, uploading: false, error: err?.message || "अपलोड हुन सकेन।" }));
    }
  }

  function requestDeleteQuotation(q: Quotation) {
    setConfirm({
      title: "कोटेसन हटाउनुहोस्",
      message: `"${q.fileName}" मेटाउने हो?`,
      onConfirm: () => { void deleteQuotation(q); },
    });
  }
  async function deleteQuotation(q: Quotation) {
    try {
      await api(`/api/quotations/${q.id}`, { method: "DELETE" });
      setNotice("कोटेसन मेटियो।");
      await loadAll(true);
    } catch (err: any) {
      if (err?.status === 401) { setSessionExpired(true); return; }
      setError(err?.message || "मेटाउन सकेन।");
    }
  }

  async function addSetting(kind: SettingKind, name: string, clear: () => void) {
    const v = name.trim();
    if (!v) return;
    setSettingsBusy(kind);
    try {
      await api(`/api/${kind}`, { method: "POST", body: JSON.stringify({ name: v }) });
      clear();
      await loadAll(true);
    } catch (err: any) {
      if (err?.status === 401) { setSessionExpired(true); return; }
      setError(err?.message || "थप्न सकेन।");
    } finally {
      setSettingsBusy("");
    }
  }
  function requestRemoveSetting(kind: SettingKind, id: number, label: string) {
    setConfirm({
      title: "हटाउने पुष्टि",
      message: `"${label}" हटाउने हो? पुराना रेकर्ड सुरक्षित रहनेछन्।`,
      onConfirm: () => { void removeSetting(kind, id, label); },
    });
  }
  async function removeSetting(kind: SettingKind, id: number, label: string) {
    setSettingsBusy(kind + id);
    try {
      await api(`/api/${kind}/${id}`, { method: "DELETE" });
      await loadAll(true);
    } catch (err: any) {
      if (err?.status === 401) { setSessionExpired(true); return; }
      setError(err?.message || "हटाउन सकेन।");
    } finally {
      setSettingsBusy("");
    }
  }

  return (
    <div className="app-shell">
      <Header
        isAdmin={isAdmin}
        bannerSrc={bannerSrc}
        theme={theme}
        toggleTheme={toggleTheme}
        logout={logout}
        done={stats.done}
        total={stats.total}
      />

      <main className="main">
        {sessionExpired && isAdmin && (
          <div className="notice notice-error" role="alert" style={{ display: 'flex', gap: 12, alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <span>सत्र सकियो। कृपया फेरि लगइन गर्नुहोस्। (तपाईंले टाइप गरेको कुरा सुरक्षित छ)</span>
            <a className="btn btn-primary btn-small" href={"/login?next=" + encodeURIComponent("/")}>लगइन</a>
          </div>
        )}
        {error && <div className="notice notice-error" role="alert">{error}</div>}
        {notice && <div className="notice notice-info" role="status">{notice}</div>}

        <Tabs isAdmin={isAdmin} tab={tab} setTab={setTab} tabRefs={tabRefs} />

        {loading ? (
          <div className="panel"><div className="empty">डाटा लोड हुँदैछ...</div></div>
        ) : (
          <>
            {tab === "problems" && (
              <ProblemsTab
                isAdmin={isAdmin}
                stats={filteredStats}
                filterStatus={filterStatus} setFilterStatus={setFilterStatus}
                search={search} setSearch={setSearch}
                filterLocation={filterLocation} setFilterLocation={setFilterLocation}
                filterWorkType={filterWorkType} setFilterWorkType={setFilterWorkType}
                groupBy={groupBy} setGroupBy={setGroupBy}
                showFilters={showFilters} setShowFilters={setShowFilters}
                locations={locations} workTypes={workTypes} jobs={jobs}
                groupedJobs={groupedJobs}
                saving={saving}
                onAddJob={openAddJob}
                onViewReason={(job) => { setFormError(""); setViewReasonJob(job); }}
                onComplete={(job) => updateJobStatus(job, "सम्पन्न", "काम सम्पन्न भयो।")}
                onRestart={(job) => updateJobStatus(job, "काम हुँदै", "काम फेरि सुरु भयो।")}
                onReason={openReasonModal}
                onEdit={openEditJob}
                onDelete={requestDeleteJob}
              />
            )}
            {tab === "summary" && (
              <SummaryTab locations={locations} jobs={jobs} onSelectLocation={(id) => {
                setFilterStatus("all");
                setFilterLocation(String(id));
                setTab("problems");
              }} />
            )}
            {tab === "materials" && <MaterialsTab rows={materialRows} />}
            {tab === "quotations" && isAdmin && (
              <QuotationsTab
                categories={categories}
                locations={locations}
                quotations={quotations}
                qFilterCategory={qFilterCategory} setQFilterCategory={setQFilterCategory}
                qSearch={qSearch} setQSearch={setQSearch}
                qForm={qForm} setQForm={setQForm}
                onToggleLocation={toggleQuoteLocation}
                onUpload={handleQuoteUpload}
                onPreview={(url, title) => setPdfViewer({ url, title })}
                onDelete={requestDeleteQuotation}
              />
            )}
            {tab === "settings" && isAdmin && (
              <SettingsTab
                locations={locations} workTypes={workTypes} categories={categories}
                newLocation={newLocation} setNewLocation={setNewLocation}
                newWorkType={newWorkType} setNewWorkType={setNewWorkType}
                newCategory={newCategory} setNewCategory={setNewCategory}
                settingsBusy={settingsBusy}
                onAdd={addSetting}
                onRemove={requestRemoveSetting}
              />
            )}
          </>
        )}

        {pdfViewer && <PdfViewer url={pdfViewer.url} title={pdfViewer.title} onClose={() => setPdfViewer(null)} />}
      </main>

      <footer className="footer">
        वेबसाइट निर्माण: <strong>DarbarTech</strong>
      </footer>

      <Dialogs
        jobModal={jobModal}
        jobForm={jobForm}
        updateJobForm={updateJobForm}
        updateMaterial={updateMaterial}
        addMaterial={addMaterial}
        removeMaterial={removeMaterial}
        saveJob={saveJob}
        saving={saving}
        formError={formError}
        conflictJob={conflictJob}
        onLoadConflict={async () => {
          await loadAll(true);
          if (!conflictJob) return;
          const fresh = (await api<Job[]>("/api/jobs")).find(j => j.id === conflictJob.id);
          if (fresh) { openEditJob(fresh); setFormError("नयाँ डाटा लोड भयो। कृपया फेरि सम्पादन गर्नुहोस्।"); }
          else { setFormError("रेकर्ड भेटिएन।"); setJobModal(null); }
        }}
        onCloseJob={() => setJobModal(null)}
        locations={locations}
        workTypes={workTypes}
        reasonModal={reasonModal}
        reasonChoice={reasonChoice} setReasonChoice={setReasonChoice}
        reasonText={reasonText} setReasonText={setReasonText}
        submitReason={submitReason}
        onCloseReason={() => setReasonModal(null)}
        viewReasonJob={viewReasonJob}
        onCloseViewReason={() => setViewReasonJob(null)}
        confirm={confirm}
        onCloseConfirm={() => setConfirm(null)}
      />
    </div>
  );
}
