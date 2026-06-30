"use client";

import Image from "next/image";
import { useState, useCallback, useMemo, Fragment, useEffect } from "react";
import Navigation from "@/components/Navigation";
import UploadArea from "@/components/UploadArea";
import TextCard from "@/components/TextCard";
import GmailShare from "@/components/GmailShare";
import { useTheme } from "@/lib/theme-hooks";
import { formatShareText } from "@/lib/utils/share";
import { applyTextFormat, type OutputFormat } from "@/lib/utils/text-format";
import type { UploadResponse } from "@/lib/types";

interface SlotState {
  file: File | null;
  previewUrl: string | null;
  uploadId: string | null;
  rawText: string;
  editableText: string;
  confidence: number;
}

const FORMATS: { value: OutputFormat; label: string }[] = [
  { value: "plain", label: "Plain Text" },
  { value: "paragraph", label: "Paragraph" },
  { value: "preserve-lines", label: "Preserve Lines" },
  { value: "bullet-list", label: "Bullet List" },
];

function emptySlot(): SlotState {
  return { file: null, previewUrl: null, uploadId: null, rawText: "", editableText: "", confidence: 0 };
}

export default function Home() {
  const { isDark, toggleTheme } = useTheme();

  const MAX_SLOTS = 6;
  const [slots, setSlots] = useState<SlotState[]>(Array.from({ length: MAX_SLOTS }, emptySlot));
  const [extractMode, setExtractMode] = useState<"separate" | "merge">("separate");
  const [outputFormat, setOutputFormat] = useState<OutputFormat>("preserve-lines");
  const [isExtracting, setIsExtracting] = useState(false);
  const [ocrError, setOcrError] = useState<string | null>(null);

  const [publicSettings, setPublicSettings] = useState<Record<string, string> | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/settings");
        const d = await res.json();
        if (!cancelled && d.success) {
          setPublicSettings(d.data);
          if (d.data.site_name) document.title = d.data.site_name;
        }
      } catch {}
    })();
    return () => { cancelled = true; };
  }, []);

  const fillCount = slots.filter((s) => s.file !== null).length;
  const hasResult = slots.some((s) => s.editableText.length > 0);

  const updateSlot = useCallback((index: number, patch: Partial<SlotState>) => {
    setSlots((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...patch };
      return next;
    });
  }, []);

  const uploadToServer = useCallback(async (file: File): Promise<{ error: string } | { uploadId: string }> => {
    try {
      const formData = new FormData();
      formData.append("image", file);
      const res = await fetch("/api/upload", { method: "POST", body: formData });
      const result: UploadResponse = await res.json();
      if (!result.success || !result.data) {
        return { error: result.message || "Upload failed" };
      }
      return { uploadId: result.data.uploadId };
    } catch {
      return { error: "Network error. Please try again." };
    }
  }, []);

  const handleSlotChange = useCallback(
    async (index: number, file: File | null, previewUrl: string | null) => {
      if (!file || !previewUrl) {
        updateSlot(index, emptySlot());
        return;
      }
      updateSlot(index, { file, previewUrl, uploadId: null });
      const result = await uploadToServer(file);
      if ("error" in result) {
        setOcrError(result.error);
        return;
      }
      updateSlot(index, { uploadId: result.uploadId });
    },
    [updateSlot, uploadToServer]
  );

  const extractSingle = useCallback(
    async (uploadId: string): Promise<{ text: string; confidence: number } | null> => {
      try {
        const res = await fetch("/api/extract-text", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ uploadId }),
        });
        const result = await res.json();
        if (!result.success) throw new Error(result.message || "OCR failed");
        return { text: result.text, confidence: result.confidence };
      } catch {
        return null;
      }
    },
    []
  );

  const handleExtract = useCallback(async () => {
    const targets = slots.filter((s) => s.uploadId);
    if (targets.length === 0) return;

    setIsExtracting(true);
    setOcrError(null);

    const results = await Promise.all(
      targets.map((s) => extractSingle(s.uploadId!))
    );

    setIsExtracting(false);

    const errors = results.filter((r) => r === null);
    if (errors.length > 0) {
      setOcrError(
        errors.length === targets.length
          ? "Text extraction failed for all images."
          : "Text extraction failed for one image."
      );
    }

    const valid = results.filter((r) => r !== null) as { text: string; confidence: number }[];

    if (valid.length === 0) return;

    if (extractMode === "merge" && valid.length >= 2) {
      const mergedRaw = valid.map(v => v.text).join("\n\n");
      const mergedConfidence = Math.round(valid.reduce((a, v) => a + v.confidence, 0) / valid.length);
      const mergedEditable = applyTextFormat(mergedRaw, outputFormat);
      updateSlot(0, { rawText: mergedRaw, editableText: mergedEditable, confidence: mergedConfidence });
      for (let i = 1; i < slots.length; i++) {
        updateSlot(i, { rawText: "", editableText: "", confidence: 0 });
      }
    } else {
      let vi = 0;
      for (let i = 0; i < slots.length; i++) {
        if (slots[i].uploadId && vi < valid.length) {
          const editable = applyTextFormat(valid[vi].text, outputFormat);
          updateSlot(i, { rawText: valid[vi].text, editableText: editable, confidence: valid[vi].confidence });
          vi++;
        }
      }
    }
  }, [slots, extractMode, outputFormat, extractSingle, updateSlot]);

  const handleFormatChange = useCallback(
    (fmt: OutputFormat) => {
      setOutputFormat(fmt);
      setSlots((prev) => {
        const next = prev.map((s) => {
          if (!s.rawText) return s;
          return { ...s, editableText: applyTextFormat(s.rawText, fmt) };
        });
        return next;
      });
    },
    []
  );

  const handleTextChange = useCallback(
    (index: number, text: string) => {
      updateSlot(index, { editableText: text });
    },
    [updateSlot]
  );

  const handleNew = useCallback(() => {
    slots.forEach((s) => {
      if (s.previewUrl) URL.revokeObjectURL(s.previewUrl);
    });
    setSlots(Array.from({ length: MAX_SLOTS }, emptySlot));
    setOcrError(null);
  }, [slots]);

  const shareText = useMemo(() => {
    const texts = slots
      .map((s) => formatShareText(s.editableText))
      .filter(Boolean);
    if (texts.length === 0) return "";
    return texts.join("\n\n");
  }, [slots]);

  const displaySlots = useMemo(() => {
    const filled = slots.filter((s) => s.editableText.length > 0);
    if (extractMode === "merge" && filled.length >= 2) {
      const avgConfidence = Math.round(filled.reduce((a, s) => a + s.confidence, 0) / filled.length);
      return [
        {
          ...filled[0],
          editableText: filled.map((s) => s.editableText).join("\n\n"),
          confidence: avgConfidence,
        },
      ];
    }
    return filled;
  }, [slots, extractMode]);

  const showHero = fillCount === 0 && !hasResult;

  return (
    <>
      <Navigation isDark={isDark} onToggleTheme={toggleTheme} appName={publicSettings?.homepage_heading || undefined} />

      <main id="main-content" className="flex-1">
        {showHero && (
          <section className="w-full px-4 pt-20 md:pt-32 pb-8 md:pb-12">
            <div className="mx-auto max-w-3xl text-center">
              <h1 className="text-4xl font-bold leading-tight tracking-tight md:text-5xl lg:text-6xl">
                Turn Screenshots into{" "}
                <span className="text-accent">Editable Text</span>
              </h1>
              <p className="mt-5 text-lg leading-relaxed text-fg-secondary md:text-xl">
                Upload up to {MAX_SLOTS} screenshots with English text. We&apos;ll extract, format, and let you copy, share, or export everything instantly.
              </p>
            </div>
          </section>
        )}

        {showHero && (
          <section className="w-full px-4 pb-6 md:pb-8">
            <div className="mx-auto max-w-4xl">
              <div className="rounded-2xl border border-border bg-surface p-6 md:p-8 shadow-sm">
                <h2 className="text-sm font-semibold text-fg-secondary uppercase tracking-wider mb-5">Why Use SnapLift?</h2>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {(Array.from({ length: 8 }, (_, i) => [
                    publicSettings?.[`feature_${i + 1}_title`] || ["Batch Upload", "Fast OCR", "Copy & Share", "Export to PDF", "Privacy First", "Clean Output", "Flexible Format", "Saves Time"][i],
                    publicSettings?.[`feature_${i + 1}_desc`] || ["Upload up to 6 screenshots in one session.", "Extract English text quickly with no external API.", "Copy with one click, share to WhatsApp, LinkedIn, or Gmail.", "Save your extracted text as a clean PDF document.", "All processing runs locally via Tesseract.js.", "No code, URLs, or noise — just readable text.", "Choose plain text, paragraph, lines, or bullet list.", "Stop typing. Extract, edit, and share in seconds."][i],
                  ])).map(([title, desc], idx) => (
                    <div key={`feat-${idx}`} className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-fg-primary">{title}</p>
                        <p className="text-xs text-fg-muted mt-0.5">{desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        <section className="w-full px-4 pt-6 md:pt-8 pb-6 md:pb-8">
          <div className="mx-auto max-w-3xl">
            <UploadArea
              slots={slots}
              onSlotChange={handleSlotChange}
            />

            {ocrError && (
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-error/10 px-4 py-3 text-sm text-error">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <line x1="15" y1="9" x2="9" y2="15" />
                  <line x1="9" y1="9" x2="15" y2="15" />
                </svg>
                <span>{ocrError}</span>
                <button onClick={() => setOcrError(null)} className="ml-auto text-error/70 hover:text-error">Dismiss</button>
              </div>
            )}

            {fillCount > 0 && (
              <div className="mt-6 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-fg-secondary uppercase tracking-wider mb-2">
                    Output Format
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {FORMATS.map((f) => (
                      <button
                        key={f.value}
                        onClick={() => handleFormatChange(f.value)}
                        className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                          outputFormat === f.value
                            ? "bg-accent text-white shadow-sm"
                            : "bg-bg-secondary text-fg-secondary hover:bg-bg-secondary/70 border border-border"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {fillCount >= 2 && (
                  <div>
                    <p className="text-xs font-semibold text-fg-secondary uppercase tracking-wider mb-2">
                      Extraction Mode
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => setExtractMode("separate")}
                        className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                          extractMode === "separate"
                            ? "bg-accent text-white shadow-sm"
                            : "bg-bg-secondary text-fg-secondary hover:bg-bg-secondary/70 border border-border"
                        }`}
                      >
                        Extract Separately
                      </button>
                      <button
                        onClick={() => setExtractMode("merge")}
                        className={`rounded-lg px-3.5 py-1.5 text-sm font-medium transition-colors ${
                          extractMode === "merge"
                            ? "bg-accent text-white shadow-sm"
                            : "bg-bg-secondary text-fg-secondary hover:bg-bg-secondary/70 border border-border"
                        }`}
                      >
                        Merge & Extract
                      </button>
                    </div>
                  </div>
                )}

                <button
                  onClick={handleExtract}
                  disabled={isExtracting || slots.every((s) => !s.uploadId)}
                  className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-accent px-6 py-3.5 text-base font-semibold text-white hover:bg-accent-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isExtracting ? (
                    <>
                      <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      Extracting...
                    </>
                  ) : extractMode === "merge" && fillCount >= 2 ? (
                    "Merge & Extract"
                  ) : (
                    "Extract Text"
                  )}
                </button>
              </div>
            )}
          </div>
        </section>

        {hasResult && (
          <section className="w-full px-4 pb-8">
            <div className="mx-auto max-w-3xl space-y-8">
              {extractMode === "separate" ? (
                displaySlots.map((slot, i) => {
                  const st = formatShareText(slot.editableText);
                  return (
                    <div key={i} className="space-y-4">
                      <TextCard
                        text={slot.editableText}
                        confidence={slot.confidence}
                        onTextChange={(t) => handleTextChange(i, t)}
                      />
                      {st && (
                        <div>
                          <p className="text-xs font-semibold text-fg-secondary uppercase tracking-wider mb-3">Share</p>
                          <div className="flex flex-wrap gap-3">
                            <a href={`https://wa.me/?text=${encodeURIComponent(st)}`} target="_blank" rel="noopener noreferrer"
                              className="flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity shadow-sm">
                              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg> WhatsApp
                            </a>
                            <button onClick={() => { const c=formatShareText(st).length>500?st.slice(0,497)+"...":st; window.open(`https://www.linkedin.com/shareArticle?mini=true&url=${encodeURIComponent(window.location.href)}&title=${encodeURIComponent("Text extracted via SnapLift")}&summary=${encodeURIComponent(c)}`,"_blank","noopener,noreferrer") }}
                              className="flex items-center gap-2 rounded-xl bg-[#0A66C2] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity shadow-sm">
                              <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg> LinkedIn
                            </button>
                            <GmailShare text={st} />
                            <button onClick={async ()=>{const{default:jsPDF}=await import("jspdf");const d=new jsPDF(),pw=d.internal.pageSize.getWidth(),mg=20;let y=mg;d.setFontSize(18);d.setFont("helvetica","bold");d.text("SnapLift — Extracted Text",mg,y);y+=10;d.setFontSize(10);d.setTextColor(150);d.text("Generated "+new Date().toLocaleString("en-US",{dateStyle:"long",timeStyle:"short"}),mg,y);y+=14;d.setFont("helvetica","normal");d.setFontSize(11);d.setTextColor(30);const ln=d.splitTextToSize(st,pw-mg*2);for(const l of ln){if(y+6>d.internal.pageSize.getHeight()-mg){d.addPage();y=mg}d.text(l,mg,y);y+=6}d.save("snaplift-extracted-text.pdf");fetch("/api/admin/track-pdf",{method:"POST"}).catch(()=>{})}}
                              className="flex items-center gap-2 rounded-xl bg-[#dc2626] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity shadow-sm">
                              <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg> Export PDF
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="space-y-4">
                  {displaySlots.map((slot, i) => (
                    <TextCard key={i} text={slot.editableText} confidence={slot.confidence}
                      onTextChange={(t) => { const idx=slots.findIndex(s=>s.editableText.length>0); if(idx>=0) handleTextChange(idx,t) }} />
                  ))}
                  {shareText && (
                    <div>
                      <p className="text-xs font-semibold text-fg-secondary uppercase tracking-wider mb-3">Share</p>
                      <div className="flex flex-wrap gap-3">
                        <a href={`https://wa.me/?text=${encodeURIComponent(formatShareText(shareText))}`} target="_blank" rel="noopener noreferrer"
                          className="flex items-center gap-2 rounded-xl bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity shadow-sm">
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg> WhatsApp
                        </a>
                        <button onClick={()=>{const c=formatShareText(shareText);const s=c.length>500?c.slice(0,497)+"...":c;window.open(`https://www.linkedin.com/shareArticle?mini=true&url=${encodeURIComponent(window.location.href)}&title=${encodeURIComponent("Text extracted via SnapLift")}&summary=${encodeURIComponent(s)}`,"_blank","noopener,noreferrer")}}
                          className="flex items-center gap-2 rounded-xl bg-[#0A66C2] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity shadow-sm">
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg> LinkedIn
                        </button>
                        <GmailShare text={formatShareText(shareText)} />
                        <button onClick={async()=>{const{default:jsPDF}=await import("jspdf");const d=new jsPDF(),pw=d.internal.pageSize.getWidth(),mg=20;let y=mg;d.setFontSize(18);d.setFont("helvetica","bold");d.text("SnapLift — Extracted Text",mg,y);y+=10;d.setFontSize(10);d.setTextColor(150);d.text("Generated "+new Date().toLocaleString("en-US",{dateStyle:"long",timeStyle:"short"}),mg,y);y+=14;d.setFont("helvetica","normal");d.setFontSize(11);d.setTextColor(30);const ln=d.splitTextToSize(shareText,pw-mg*2);for(const l of ln){if(y+6>d.internal.pageSize.getHeight()-mg){d.addPage();y=mg}d.text(l,mg,y);y+=6}d.save("snaplift-extracted-text.pdf");fetch("/api/admin/track-pdf",{method:"POST"}).catch(()=>{})}}
                          className="flex items-center gap-2 rounded-xl bg-[#dc2626] px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity shadow-sm">
                          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg> Export PDF
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-center gap-3 pt-2 pb-4">
                <button onClick={handleNew}
                  className="flex items-center gap-2 rounded-xl border-2 border-accent px-6 py-3 text-sm font-semibold text-accent hover:bg-accent hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
                  Back to Home
                </button>
              </div>
            </div>
          </section>
        )}
      </main>

      <footer className="border-t border-border py-8 text-center text-sm text-fg-muted">
        <div className="mx-auto max-w-7xl px-4">
          <div className="flex flex-col items-center gap-3 sm:flex-row sm:justify-center">
            <Image src={publicSettings?.author_image_url || "/myimage.png"} alt={publicSettings?.author_name || "Ali Khan"} width={40} height={40} className="h-10 w-10 rounded-full object-cover" unoptimized />
            <div className="flex flex-col sm:flex-row sm:items-center sm:gap-1.5">
              <span>{publicSettings?.author_name || "Ali Khan"}{publicSettings?.author_tagline ? ` \u2013 ${publicSettings.author_tagline}` : ""}, creator of this project.</span>
              <span className="hidden sm:inline">&middot;</span>
              <span>{publicSettings?.homepage_heading || "SnapLift"} &mdash; {publicSettings?.homepage_description || "Extract Text from Screenshots."}</span>
            </div>
            <span className="hidden sm:inline text-fg-muted">&middot;</span>
            <a
              href="/admin/login"
              className="inline-flex items-center gap-2 rounded-xl border border-accent/40 bg-accent/5 px-4 py-2 text-sm font-semibold text-accent hover:bg-accent hover:text-white transition-colors animate-pulse-subtle"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <path d="M7 11V7a5 5 0 0110 0v4" />
              </svg>
              Admin Panel
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
