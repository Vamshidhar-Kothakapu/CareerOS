import { useEffect, useRef, useState } from "react";
import { resumes as resumesApi } from "../api";

// Module-level cache so switching tabs / re-rendering the list doesn't
// re-fetch and re-render a thumbnail we've already generated this session.
const thumbCache = new Map();

let pdfjsLibPromise = null;
function loadPdfjs() {
  if (!pdfjsLibPromise) {
    pdfjsLibPromise = import("pdfjs-dist").then((pdfjsLib) => {
      pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url
      ).href;
      return pdfjsLib;
    });
  }
  return pdfjsLibPromise;
}

function isPdf(resume) {
  if (resume.content_type) return resume.content_type === "application/pdf";
  return /\.pdf$/i.test(resume.original_filename || "");
}

function fileKind(resume) {
  const name = (resume.original_filename || "").toLowerCase();
  if (isPdf(resume)) return "PDF";
  if (name.endsWith(".docx")) return "DOCX";
  if (name.endsWith(".doc")) return "DOC";
  return "FILE";
}

async function renderPdfThumbnail(id) {
  const [pdfjsLib, blob] = await Promise.all([loadPdfjs(), resumesApi.fetchBlob(id)]);
  const arrayBuffer = await blob.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const page = await pdf.getPage(1);

  const targetWidth = 320; // rendered at 2x for crispness, displayed smaller
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = targetWidth / baseViewport.width;
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const ctx = canvas.getContext("2d");

  await page.render({ canvasContext: ctx, viewport }).promise;
  const dataUrl = canvas.toDataURL("image/png");

  pdf.destroy();
  return dataUrl;
}

/** Shows a real preview of a resume's first page (PDF) or a labeled file badge (Word docs). */
export default function ResumeThumbnail({ resume, className = "" }) {
  const cacheKey = resume.id;
  const [status, setStatus] = useState(thumbCache.has(cacheKey) ? "ready" : "loading");
  const [dataUrl, setDataUrl] = useState(thumbCache.get(cacheKey) || null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (!isPdf(resume)) {
      setStatus("unsupported");
      return;
    }
    if (thumbCache.has(cacheKey)) {
      setDataUrl(thumbCache.get(cacheKey));
      setStatus("ready");
      return;
    }

    let cancelled = false;
    setStatus("loading");
    renderPdfThumbnail(resume.id)
      .then((url) => {
        if (cancelled) return;
        thumbCache.set(cacheKey, url);
        setDataUrl(url);
        setStatus("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setStatus("error");
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey]);

  const kind = fileKind(resume);

  if (status === "ready" && dataUrl) {
    return (
      <img
        src={dataUrl}
        alt=""
        className={`h-full w-full rounded-lg object-cover object-top ${className}`}
        draggable={false}
      />
    );
  }

  if (status === "loading") {
    return (
      <div className={`h-full w-full rounded-lg skeleton-shimmer ${className}`} aria-hidden="true" />
    );
  }

  // "unsupported" (non-PDF, e.g. .doc/.docx) or "error" (PDF failed to render):
  // fall back to a clean file-type badge instead of a blank/broken preview.
  return (
    <div
      className={`flex h-full w-full flex-col items-center justify-center gap-2 rounded-lg bg-ink-3 ${className}`}
      aria-hidden="true"
    >
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="text-ink/70">
        <path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z" />
        <path d="M14 3v6h6" />
      </svg>
      <span className="font-body text-[10px] font-semibold tracking-wide text-ink/50">{kind}</span>
    </div>
  );
}
