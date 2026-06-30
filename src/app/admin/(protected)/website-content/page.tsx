"use client";

import { useEffect, useState } from "react";

type Setting = { key: string; value: string };

const FIELD_DEFS: { key: string; label: string; hint: string }[] = [
  { key: "site_name", label: "Site Name", hint: "Shown in browser tab title" },
  { key: "homepage_heading", label: "Hero Headline", hint: "Large heading on homepage hero" },
  { key: "homepage_description", label: "Hero Subtext", hint: "Description below the hero heading" },
  { key: "author_name", label: "Footer — Author Name", hint: "Displayed next to profile image in footer" },
  { key: "author_tagline", label: "Footer — Author Tagline", hint: "Shown after author name" },
  { key: "author_image_url", label: "Footer — Profile Image URL", hint: "Relative or full URL" },
  { key: "feature_1_title", label: "Feature 1 — Title", hint: '"Batch Upload" card' },
  { key: "feature_1_desc", label: "Feature 1 — Description", hint: '"Upload up to 6 screenshots..."' },
  { key: "feature_2_title", label: "Feature 2 — Title", hint: '"Fast OCR" card' },
  { key: "feature_2_desc", label: "Feature 2 — Description", hint: '"Extract English text quickly..."' },
  { key: "feature_3_title", label: "Feature 3 — Title", hint: '"Copy & Share" card' },
  { key: "feature_3_desc", label: "Feature 3 — Description", hint: '"Copy with one click..."' },
  { key: "feature_4_title", label: "Feature 4 — Title", hint: '"Export to PDF" card' },
  { key: "feature_4_desc", label: "Feature 4 — Description", hint: '"Save your extracted text..."' },
  { key: "feature_5_title", label: "Feature 5 — Title", hint: '"Privacy First" card' },
  { key: "feature_5_desc", label: "Feature 5 — Description", hint: '"All processing runs locally..."' },
  { key: "feature_6_title", label: "Feature 6 — Title", hint: '"Clean Output" card' },
  { key: "feature_6_desc", label: "Feature 6 — Description", hint: '"No code, URLs, or noise..."' },
  { key: "feature_7_title", label: "Feature 7 — Title", hint: '"Flexible Format" card' },
  { key: "feature_7_desc", label: "Feature 7 — Description", hint: '"Choose plain text, paragraph..."' },
  { key: "feature_8_title", label: "Feature 8 — Title", hint: '"Saves Time" card' },
  { key: "feature_8_desc", label: "Feature 8 — Description", hint: '"Stop typing. Extract, edit..."' },
];

const ALL_KEYS = new Set(FIELD_DEFS.map(d => d.key));

const DEFAULTS: Setting[] = [
  { key: "site_name", value: "SnapLift - Extract Text from Screenshots" },
  { key: "homepage_heading", value: "SnapLift" },
  { key: "homepage_description", value: "Extract Text from Screenshots." },
  { key: "author_name", value: "Ali Khan" },
  { key: "author_tagline", value: "Software Engineer" },
  { key: "author_image_url", value: "/myimage.png" },
  { key: "feature_1_title", value: "Batch Upload" },
  { key: "feature_1_desc", value: "Upload up to 6 screenshots in one session." },
  { key: "feature_2_title", value: "Fast OCR" },
  { key: "feature_2_desc", value: "Extract English text quickly with no external API." },
  { key: "feature_3_title", value: "Copy & Share" },
  { key: "feature_3_desc", value: "Copy with one click, share to WhatsApp, LinkedIn, or Gmail." },
  { key: "feature_4_title", value: "Export to PDF" },
  { key: "feature_4_desc", value: "Save your extracted text as a clean PDF document." },
  { key: "feature_5_title", value: "Privacy First" },
  { key: "feature_5_desc", value: "All processing runs locally via Tesseract.js." },
  { key: "feature_6_title", value: "Clean Output" },
  { key: "feature_6_desc", value: "No code, URLs, or noise — just readable text." },
  { key: "feature_7_title", value: "Flexible Format" },
  { key: "feature_7_desc", value: "Choose plain text, paragraph, lines, or bullet list." },
  { key: "feature_8_title", value: "Saves Time" },
  { key: "feature_8_desc", value: "Stop typing. Extract, edit, and share in seconds." },
];

export default function WebsiteContentPage() {
  const [settings, setSettings] = useState<Setting[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/admin/settings");
        const d = await res.json();
        if (!cancelled && d.success) {
          const existing = d.data.filter((s: Setting) => ALL_KEYS.has(s.key));
          const existingKeys = new Set(existing.map((s: Setting) => s.key));
          const merged = [...existing, ...DEFAULTS.filter(d => !existingKeys.has(d.key))];
          merged.sort((a, b) => FIELD_DEFS.findIndex(f => f.key === a.key) - FIELD_DEFS.findIndex(f => f.key === b.key));
          setSettings(merged);
        }
      } catch {}
      if (!cancelled) setLoading(false);
    })();
    return () => { cancelled = true; };
  }, []);

  const update = (key: string, value: string) =>
    setSettings(s => s.map(e => e.key === key ? { ...e, value } : e));

  const save = async () => {
    setSaving(true); setMsg("");
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT", body: JSON.stringify(settings),
        headers: { "Content-Type": "application/json" },
      });
      const d = await res.json();
      setMsg(d.success ? "All content saved." : "Error saving content.");
    } catch { setMsg("Error saving content."); }
    setSaving(false);
  };

  const section = (title: string, keys: string[]) => (
    <div key={title} className="rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-fg-primary mb-4 flex items-center gap-2">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-fg-muted"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        {title}
      </h2>
      <div className="space-y-3">
        {settings.filter(s => keys.includes(s.key)).map(s => {
          const def = FIELD_DEFS.find(f => f.key === s.key)!;
          return (
            <div key={s.key}>
              <label className="block text-sm font-medium text-fg-primary mb-1">{def.label}</label>
              <input
                value={s.value}
                onChange={e => update(s.key, e.target.value)}
                className="w-full rounded-xl border border-border bg-bg-secondary px-4 py-2.5 text-sm text-fg-primary placeholder:text-fg-muted focus:outline-none focus:ring-2 focus:ring-accent"
              />
              <p className="text-[11px] text-fg-muted mt-0.5">{def.hint}</p>
            </div>
          );
        })}
      </div>
    </div>
  );

  if (loading) {
    return (
      <div className="max-w-3xl">
        <h1 className="text-xl font-bold text-fg-primary mb-6">Website Content</h1>
        <p className="text-sm text-fg-muted">Loading...</p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-xl font-bold text-fg-primary mb-1">Website Content</h1>
      <p className="text-sm text-fg-muted mb-6">Edit the text that appears on your public site.</p>

      <div className="space-y-5">
        {section("Hero Section", ["site_name", "homepage_heading", "homepage_description"])}
        {section("Footer / Author", ["author_name", "author_tagline", "author_image_url"])}
        {section("Feature Cards", [
          "feature_1_title", "feature_1_desc",
          "feature_2_title", "feature_2_desc",
          "feature_3_title", "feature_3_desc",
          "feature_4_title", "feature_4_desc",
          "feature_5_title", "feature_5_desc",
          "feature_6_title", "feature_6_desc",
          "feature_7_title", "feature_7_desc",
          "feature_8_title", "feature_8_desc",
        ])}
      </div>

      <div className="flex items-center gap-3 mt-6">
        <button onClick={save} disabled={saving} className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity disabled:opacity-50 shadow-sm">
          {saving ? "Saving..." : "Save All Changes"}
        </button>
        {msg && <span className="text-sm text-fg-muted">{msg}</span>}
      </div>
    </div>
  );
}
