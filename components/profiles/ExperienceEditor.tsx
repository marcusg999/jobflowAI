"use client";

import { useState } from "react";
import type { ExperienceBlock } from "@/types/profiles";
import { PlusCircle, Pencil, Trash2, X, Check } from "lucide-react";

interface ExperienceEditorProps {
  experience: ExperienceBlock[];
  onUpdate: (updated: Partial<ExperienceBlock> & { id: string }) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function ExperienceEditor({ experience, onUpdate, onDelete }: ExperienceEditorProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<ExperienceBlock>>({});

  function startEdit(block: ExperienceBlock) {
    setEditingId(block.id);
    setEditDraft({
      title: block.title,
      company: block.company,
      start_date: block.start_date,
      end_date: block.end_date ?? "",
      is_current: block.is_current,
      bullets: block.bullets,
    });
  }

  async function save() {
    if (!editingId) return;
    await onUpdate({ id: editingId, ...editDraft });
    setEditingId(null);
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Experience</h3>
      </div>

      {experience.map((block) =>
        editingId === block.id ? (
          <div key={block.id} className="border border-blue-200 rounded-lg p-4 bg-blue-50 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Title</label>
                <input
                  className="w-full text-sm border border-gray-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={editDraft.title ?? ""}
                  onChange={(e) => setEditDraft((d) => ({ ...d, title: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Company</label>
                <input
                  className="w-full text-sm border border-gray-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={editDraft.company ?? ""}
                  onChange={(e) => setEditDraft((d) => ({ ...d, company: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Start date</label>
                <input
                  type="date"
                  className="w-full text-sm border border-gray-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={editDraft.start_date ?? ""}
                  onChange={(e) => setEditDraft((d) => ({ ...d, start_date: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">End date</label>
                <input
                  type="date"
                  disabled={editDraft.is_current}
                  className="w-full text-sm border border-gray-300 rounded-lg px-2.5 py-1.5 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                  value={editDraft.end_date ?? ""}
                  onChange={(e) => setEditDraft((d) => ({ ...d, end_date: e.target.value }))}
                />
                <label className="flex items-center gap-1.5 mt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editDraft.is_current ?? false}
                    onChange={(e) => setEditDraft((d) => ({ ...d, is_current: e.target.checked, end_date: "" }))}
                  />
                  <span className="text-xs text-gray-500">Current role</span>
                </label>
              </div>
            </div>

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setEditingId(null)}
                className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700"
              >
                <X className="w-4 h-4" /> Cancel
              </button>
              <button
                onClick={save}
                className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 font-medium"
              >
                <Check className="w-4 h-4" /> Save
              </button>
            </div>
          </div>
        ) : (
          <div key={block.id} className="border border-gray-200 rounded-lg p-4 bg-white">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-medium text-gray-900 text-sm">{block.title}</p>
                <p className="text-sm text-gray-500">{block.company}</p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {block.start_date} — {block.is_current ? "Present" : (block.end_date ?? "Unknown")}
                </p>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button onClick={() => startEdit(block)} className="text-gray-400 hover:text-blue-500">
                  <Pencil className="w-4 h-4" />
                </button>
                <button onClick={() => onDelete(block.id)} className="text-gray-400 hover:text-red-500">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
            {block.bullets.length > 0 && (
              <ul className="mt-2 space-y-1">
                {block.bullets.slice(0, 3).map((b, i) => (
                  <li key={i} className="text-xs text-gray-600 pl-3 relative before:absolute before:left-0 before:content-['•']">
                    {b}
                  </li>
                ))}
                {block.bullets.length > 3 && (
                  <li className="text-xs text-gray-400 pl-3">+{block.bullets.length - 3} more</li>
                )}
              </ul>
            )}
          </div>
        )
      )}

      {experience.length === 0 && (
        <p className="text-sm text-gray-400 italic">No experience blocks extracted.</p>
      )}

      <button className="flex items-center gap-1.5 text-sm text-blue-600 hover:text-blue-700">
        <PlusCircle className="w-4 h-4" /> Add experience
      </button>
    </div>
  );
}
