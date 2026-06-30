"use client";

import { useCallback, useRef, useState } from "react";
import {
  ACCEPTED_FORMATS,
  ACCEPTED_EXTENSIONS,
  MAX_FILE_SIZE,
  MAX_FILE_SIZE_MB,
} from "@/lib/constants";

interface SlotData {
  file: File | null;
  previewUrl: string | null;
}

interface UploadAreaProps {
  slots: SlotData[];
  onSlotChange: (index: number, file: File | null, previewUrl: string | null) => void;
}

export default function UploadArea({ slots, onSlotChange }: UploadAreaProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const slotRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fillCount = slots.filter((s) => s.file !== null).length;

  const validateFile = useCallback((file: File): string | null => {
    if (!ACCEPTED_FORMATS.includes(file.type)) {
      return `Unsupported format. Please use ${ACCEPTED_EXTENSIONS}.`;
    }
    if (file.size > MAX_FILE_SIZE) {
      return `File is too large. Maximum size is ${MAX_FILE_SIZE_MB} MB.`;
    }
    return null;
  }, []);

  const fillSlot = useCallback(
    (index: number, file: File) => {
      const err = validateFile(file);
      if (err) {
        setError(err);
        return;
      }
      setError(null);
      const url = URL.createObjectURL(file);
      onSlotChange(index, file, url);
    },
    [validateFile, onSlotChange]
  );

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      e.target.value = "";
      if (files.length === 0) return;

      if (slotRef.current !== null) {
        fillSlot(slotRef.current, files[0]);
        slotRef.current = null;
        return;
      }

      let fi = 0;
      for (let i = 0; i < slots.length && fi < files.length; i++) {
        if (!slots[i].file) {
          fillSlot(i, files[fi]);
          fi++;
        }
      }
    },
    [fillSlot, slots]
  );

  const handleOpenPicker = useCallback(
    (targetSlot?: number) => {
      slotRef.current = targetSlot ?? null;
      inputRef.current?.click();
    },
    []
  );

  const handleRemove = useCallback(
    (index: number) => {
      onSlotChange(index, null, null);
    },
    [onSlotChange]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      const files = Array.from(e.dataTransfer.files || []).filter((f) =>
        ACCEPTED_FORMATS.includes(f.type)
      );
      let fi = 0;
      for (let i = 0; i < slots.length && fi < files.length; i++) {
        if (!slots[i].file) {
          fillSlot(i, files[fi]);
          fi++;
        }
      }
    },
    [fillSlot, slots]
  );

  return (
    <div className="w-full space-y-4">
      {fillCount > 0 && (
        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
          {slots.map(
            (slot, i) =>
              slot.file && (
                <div
                  key={i}
                  className="relative overflow-hidden rounded-2xl border-2 border-border bg-bg-secondary"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={slot.previewUrl!}
                    alt={`Screenshot ${i + 1}`}
                    className="h-auto w-full object-contain"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                  />
                  <div className="absolute inset-0 flex items-center justify-center gap-3 bg-black/40">
                    <button
                      onClick={() => handleOpenPicker(i)}
                      className="flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-medium text-[#111] hover:bg-gray-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                      Replace
                    </button>
                    <button
                      onClick={() => handleRemove(i)}
                      className="flex h-10 items-center gap-2 rounded-xl bg-white px-4 text-sm font-medium text-[#111] hover:bg-gray-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <polyline points="3 6 5 6 21 6" />
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                      Remove
                    </button>
                  </div>
                </div>
              )
          )}
        </div>
      )}

      {fillCount < slots.length && (
        <div
          role="button"
          tabIndex={0}
          aria-label="Upload screenshot"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => handleOpenPicker()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              handleOpenPicker();
            }
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-4 rounded-2xl border-2 border-dashed p-12 transition-colors md:p-16 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent ${
            isDragging
              ? "border-accent bg-accent/5"
              : "border-border hover:border-accent/50 hover:bg-bg-secondary"
          }`}
        >
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-bg-secondary">
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-fg-secondary"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold">
              Upload up to {slots.length} English Screenshots
            </p>
            <p className="mt-1 text-sm text-fg-secondary">
              or drag and drop
            </p>
          </div>
          <p className="text-xs text-fg-muted">
            {ACCEPTED_EXTENSIONS} &middot; Up to {MAX_FILE_SIZE_MB} MB &middot; Max {slots.length} images
          </p>
        </div>
      )}

      {slots.map(
        (slot, i) =>
          slot.file && (
            <p key={i} className="text-sm text-fg-muted">
              Screenshot {i + 1}: {slot.file.name}
            </p>
          )
      )}

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_FORMATS.join(",")}
        multiple
        className="hidden"
        onChange={handleFileSelect}
        aria-hidden="true"
      />

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-error/10 px-4 py-3 text-sm text-error">
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="15" y1="9" x2="9" y2="15" />
            <line x1="9" y1="9" x2="15" y2="15" />
          </svg>
          {error}
        </div>
      )}
    </div>
  );
}
