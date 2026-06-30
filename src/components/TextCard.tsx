"use client";

import { useState, useCallback } from "react";

interface TextCardProps {
  text: string;
  confidence: number;
  onTextChange?: (text: string) => void;
}

export default function TextCard({ text, confidence, onTextChange }: TextCardProps) {
  const [copied, setCopied] = useState(false);

  const copyToClipboard = useCallback(async (txt: string) => {
    try {
      await navigator.clipboard.writeText(txt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = txt;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }, []);

  const handleCopy = useCallback(() => {
    copyToClipboard(text);
  }, [text, copyToClipboard]);

  const handleEdit = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onTextChange?.(e.target.value);
  }, [onTextChange]);

  const lineCount = text.split("\n").length;

  return (
    <div className="w-full">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-fg-primary">Extracted Text</h2>
          <span className={`rounded-md px-2 py-0.5 text-[11px] font-medium ${
            confidence >= 90 ? "bg-green-500/10 text-green-600 dark:text-green-400" :
            confidence >= 70 ? "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400" :
            "bg-red-500/10 text-red-600 dark:text-red-400"
          }`}>
            {confidence >= 90 ? "High" : confidence >= 70 ? "Medium" : "Low"} confidence
          </span>
          <span className="text-[11px] text-fg-muted">
            {lineCount} line{lineCount !== 1 ? "s" : ""}
          </span>
        </div>
        <button
          onClick={handleCopy}
          className="flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent shadow-sm"
        >
          {copied ? (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12" />
              </svg>
              Copied!
            </>
          ) : (
            <>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
              </svg>
              Copy Text
            </>
          )}
        </button>
      </div>

      <div className="rounded-2xl border border-border bg-surface shadow-md">
        <div className="overflow-x-auto">
          <textarea
            value={text}
            onChange={handleEdit}
            className="w-full min-h-[220px] resize-y border-0 bg-transparent px-5 py-4 text-sm leading-relaxed text-fg-primary focus:outline-none focus:ring-0 selection:bg-accent/20"
            spellCheck={false}
            placeholder="No text extracted"
          />
        </div>
        <div className="flex items-center justify-between border-t border-border px-5 py-3">
          <span className="text-[11px] text-fg-muted">{onTextChange ? "Edit the text as needed" : "Select all text or click Copy"}</span>
          {copied && <span className="text-[11px] font-medium text-green-600 dark:text-green-400">Copied to clipboard</span>}
        </div>
      </div>
    </div>
  );
}
