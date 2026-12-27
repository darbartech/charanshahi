"use client";

import { useEffect, useRef, useState } from "react";

type Props = {
  url: string;
  title: string;
  onClose: () => void;
};

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function PdfViewer({ url, title, onClose }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const viewerRef = useRef<HTMLDivElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const items = () => Array.from(viewerRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) || []);
    items()[0]?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); onCloseRef.current(); return; }
      if (e.key !== "Tab") return;
      const list = items();
      if (list.length === 0) return;
      if (e.shiftKey && document.activeElement === list[0]) { e.preventDefault(); list[list.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === list[list.length - 1]) { e.preventDefault(); list[0].focus(); }
    }
    window.addEventListener("keydown", onKey, true);
    return () => { window.removeEventListener("keydown", onKey, true); previous?.focus?.(); };
  }, []);

  useEffect(() => {
    let cancelled = false;
    let pdfDoc: any = null;

    async function run() {
      try {
        setLoading(true);
        setError("");
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const loadingTask = pdfjs.getDocument({ url, withCredentials: true });
        pdfDoc = await loadingTask.promise;
        if (cancelled) return;

        const container = containerRef.current;
        if (!container) return;
        container.innerHTML = "";

        for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
          if (cancelled) return;
          const page = await pdfDoc.getPage(pageNum);
          const baseViewport = page.getViewport({ scale: 1 });
          const width = Math.min(container.clientWidth - 16, 1100);
          const scale = width / baseViewport.width;
          const viewport = page.getViewport({ scale: Math.max(scale, 0.5) });
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.style.width = "100%";
          canvas.style.height = "auto";
          canvas.style.display = "block";
          canvas.style.margin = "0 auto 12px";
          canvas.style.background = "#fff";
          container.appendChild(canvas);
          if (context) {
            await page.render({ canvasContext: context, viewport }).promise;
          }
        }
      } catch (e: any) {
        if (!cancelled) setError(e?.message || "PDF खोल्न सकिएन।");
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    run();
    return () => {
      cancelled = true;
      if (pdfDoc?.destroy) pdfDoc.destroy();
    };
  }, [url]);

  return (
    <div className="pdf-viewer" role="dialog" aria-modal="true" aria-label={title} ref={viewerRef}>
      <div className="pdf-viewer-bar">
        <div className="pdf-viewer-title">{title}</div>
        <div className="row">
          <a className="btn btn-small" href={url} target="_blank" rel="noreferrer">डाउनलोड</a>
          <button type="button" className="btn btn-small" onClick={onClose}>बन्द गर्नुहोस्</button>
        </div>
      </div>
      <div className="pdf-viewer-body">
        {loading && <div className="notice notice-info">PDF लोड हुँदैछ...</div>}
        {error && <div className="notice notice-error">{error}</div>}
        <div ref={containerRef} className="pdf-pages" />
      </div>
    </div>
  );
}
