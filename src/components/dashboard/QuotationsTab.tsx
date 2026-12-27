"use client";

import React from "react";
import { fileIsPdf, Location, Quotation, QuotationCategory } from "./shared";

export type QuoteForm = {
  categoryId: string;
  locationIds: number[];
  file: File | null;
  uploading: boolean;
  error: string;
};

type Props = {
  categories: QuotationCategory[];
  locations: Location[];
  quotations: Quotation[];
  qFilterCategory: string;
  setQFilterCategory: (v: string) => void;
  qSearch: string;
  setQSearch: (v: string) => void;
  qForm: QuoteForm;
  setQForm: React.Dispatch<React.SetStateAction<QuoteForm>>;
  onToggleLocation: (id: number) => void;
  onUpload: (e: React.FormEvent) => void;
  onPreview: (url: string, title: string) => void;
  onDelete: (q: Quotation) => void;
};

export default function QuotationsTab(p: Props) {
  const filtered = p.quotations.filter(q => {
    if (p.qFilterCategory !== "all" && String(q.categoryId) !== p.qFilterCategory) return false;
    if (p.qSearch.trim() && !q.fileName.toLowerCase().includes(p.qSearch.trim().toLowerCase())) return false;
    return true;
  }).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <section id="panel-quotations" role="tabpanel" aria-labelledby="tab-quotations">
      <div className="panel">
        <h2>कोटेसन</h2>
        <div className="toolbar" style={{ marginBottom: 16 }}>
          <div className="field">
            <label htmlFor="qCategory">श्रेणी</label>
            <select id="qCategory" value={p.qFilterCategory} onChange={(e) => p.setQFilterCategory(e.target.value)}>
              <option value="all">सबै श्रेणी</option>
              {p.categories.filter(c => c.active).map(c => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="qSearch">खोज</label>
            <input id="qSearch" value={p.qSearch} onChange={(e) => p.setQSearch(e.target.value)} placeholder="फाइल नाम..." />
          </div>
        </div>

        <form className="upload-box" onSubmit={p.onUpload}>
          <h3 style={{ marginTop: 0 }}>नयाँ कोटेसन अपलोड</h3>
          {p.qForm.error && <div className="notice notice-error" role="alert">{p.qForm.error}</div>}
          <div className="form-grid">
            <div className="field">
              <label htmlFor="qCat">श्रेणी *</label>
              <select id="qCat" value={p.qForm.categoryId} onChange={(e) => p.setQForm(f => ({ ...f, categoryId: e.target.value }))} required>
                <option value="">छान्नुहोस्</option>
                {p.categories.filter(c => c.active).map(c => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label htmlFor="quote-file">PDF / फोटो *</label>
              <input id="quote-file" type="file" accept="application/pdf,image/*" onChange={(e) => p.setQForm(f => ({ ...f, file: e.target.files?.[0] || null }))} required />
            </div>
            <div className="field full">
              <label>स्थान (ऐच्छिक, एकभन्दा बढी छान्न सकिन्छ)</label>
              <div className="check-grid">
                {p.locations.filter(l => l.active).map(l => (
                  <label key={l.id} className="check-item">
                    <input
                      type="checkbox"
                      checked={p.qForm.locationIds.includes(l.id)}
                      onChange={() => p.onToggleLocation(l.id)}
                    />
                    <span>{l.name}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>
          <div style={{ marginTop: 12 }}>
            <button type="submit" className="btn btn-primary" disabled={p.qForm.uploading}>
              {p.qForm.uploading ? "अपलोड हुँदै..." : "अपलोड गर्नुहोस्"}
            </button>
          </div>
        </form>

        <div className="quote-list">
          {filtered.length === 0 ? (
            <div className="empty">कुनै कोटेसन भेटिएन।</div>
          ) : filtered.map(q => {
            const fileUrl = `/api/files?url=${encodeURIComponent(q.blobUrl)}`;
            return (
              <div key={q.id} className="quote-row">
                <div className="quote-row-main">
                  <div className="quote-name">{q.fileName}</div>
                  <div className="quote-meta">{q.categoryName || "श्रेणी छैन"}</div>
                  <div className="quote-locs">
                    {q.locations.length === 0
                      ? <span className="muted">स्थान: (तोकिएको छैन)</span>
                      : q.locations.map(l => <span key={l.id} className="tag">{l.name}</span>)}
                  </div>
                </div>
                <div className="quote-actions">
                  {fileIsPdf(q) ? (
                    <button type="button" className="btn btn-small" onClick={() => p.onPreview(fileUrl, q.fileName)}>PDF हेर्नुहोस्</button>
                  ) : (
                    <a className="btn btn-small" href={fileUrl} target="_blank" rel="noreferrer">फोटो हेर्नुहोस्</a>
                  )}
                  <a className="btn btn-small" href={`${fileUrl}&download=1`}>डाउनलोड</a>
                  <button type="button" className="btn btn-small btn-danger" onClick={() => p.onDelete(q)}>हटाउनुहोस्</button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
