"use client";

import type { Education } from "@/types/profiles";
import { GraduationCap, Pencil, Trash2 } from "lucide-react";

interface EducationEditorProps {
  education: Education[];
  onDelete: (id: string) => Promise<void>;
}

export function EducationEditor({ education, onDelete }: EducationEditorProps) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Education</h3>

      {education.map((edu) => (
        <div key={edu.id} className="border border-gray-200 rounded-lg p-4 bg-white flex items-start justify-between gap-2">
          <div className="flex items-start gap-3">
            <GraduationCap className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-medium text-gray-900 text-sm">{edu.institution}</p>
              {(edu.degree || edu.field_of_study) && (
                <p className="text-sm text-gray-500">
                  {[edu.degree, edu.field_of_study].filter(Boolean).join(", ")}
                </p>
              )}
              {(edu.start_date || edu.end_date) && (
                <p className="text-xs text-gray-400 mt-0.5">
                  {edu.start_date ?? "?"} — {edu.end_date ?? "Present"}
                </p>
              )}
              {edu.gpa && <p className="text-xs text-gray-400">GPA: {edu.gpa}</p>}
            </div>
          </div>
          <div className="flex gap-2 flex-shrink-0">
            <button className="text-gray-400 hover:text-blue-500">
              <Pencil className="w-4 h-4" />
            </button>
            <button onClick={() => onDelete(edu.id)} className="text-gray-400 hover:text-red-500">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      ))}

      {education.length === 0 && (
        <p className="text-sm text-gray-400 italic">No education extracted.</p>
      )}
    </div>
  );
}
