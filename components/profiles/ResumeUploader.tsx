"use client";

import { useRef, useState, useCallback } from "react";
import { UploadCloud, FileText, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface ResumeUploaderProps {
  onFileSelected: (file: File) => void;
  disabled?: boolean;
}

const ACCEPTED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const MAX_SIZE_MB = 10;

export function ResumeUploader({ onFileSelected, disabled }: ResumeUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [selected, setSelected] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  function validate(file: File): string | null {
    if (!ACCEPTED_TYPES.includes(file.type)) return "Only PDF and DOCX files are accepted.";
    if (file.size > MAX_SIZE_MB * 1024 * 1024) return `File must be under ${MAX_SIZE_MB} MB.`;
    return null;
  }

  function accept(file: File) {
    const err = validate(file);
    if (err) { setError(err); return; }
    setError(null);
    setSelected(file);
    onFileSelected(file);
  }

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setDragging(false);
      if (disabled) return;
      const file = e.dataTransfer.files[0];
      if (file) accept(file);
    },
    [disabled] // eslint-disable-line react-hooks/exhaustive-deps
  );

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => { e.preventDefault(); if (!disabled) setDragging(true); }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
        onClick={() => !disabled && inputRef.current?.click()}
        className={cn(
          "border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors",
          dragging && "border-blue-400 bg-blue-50",
          !dragging && "border-gray-300 hover:border-gray-400 bg-gray-50",
          disabled && "opacity-50 cursor-not-allowed",
          selected && "border-green-400 bg-green-50"
        )}
      >
        <input
          ref={inputRef}
          type="file"
          className="hidden"
          accept=".pdf,.docx"
          disabled={disabled}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) accept(file);
          }}
        />

        {selected ? (
          <div className="flex items-center justify-center gap-2">
            <FileText className="w-5 h-5 text-green-600" />
            <span className="text-sm font-medium text-green-700 truncate max-w-xs">
              {selected.name}
            </span>
            <button
              type="button"
              onClick={(e) => { e.stopPropagation(); setSelected(null); }}
              className="text-green-500 hover:text-red-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <>
            <UploadCloud className="w-8 h-8 text-gray-400 mx-auto mb-2" />
            <p className="text-sm font-medium text-gray-700">
              Drop your resume here or <span className="text-blue-600">browse</span>
            </p>
            <p className="text-xs text-gray-400 mt-1">PDF or DOCX · Max {MAX_SIZE_MB} MB</p>
          </>
        )}
      </div>

      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
