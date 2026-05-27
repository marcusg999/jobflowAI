"use client";

import type { Skill } from "@/types/profiles";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface SkillsEditorProps {
  skills: Skill[];
  onDelete: (id: string) => Promise<void>;
}

const CATEGORY_COLORS: Record<string, string> = {
  language:  "bg-blue-100 text-blue-700",
  framework: "bg-purple-100 text-purple-700",
  tool:      "bg-amber-100 text-amber-700",
  soft:      "bg-green-100 text-green-700",
  domain:    "bg-gray-100 text-gray-700",
};

export function SkillsEditor({ skills, onDelete }: SkillsEditorProps) {
  const byCategory: Record<string, Skill[]> = {};
  for (const skill of skills) {
    const cat = skill.category ?? "domain";
    if (!byCategory[cat]) byCategory[cat] = [];
    byCategory[cat].push(skill);
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Skills</h3>

      {Object.entries(byCategory).map(([category, items]) => (
        <div key={category}>
          <p className="text-xs text-gray-400 capitalize mb-1.5">{category}</p>
          <div className="flex flex-wrap gap-1.5">
            {items.map((skill) => (
              <span
                key={skill.id}
                className={cn(
                  "flex items-center gap-1 text-xs px-2 py-1 rounded-full font-medium",
                  CATEGORY_COLORS[skill.category ?? "domain"]
                )}
              >
                {skill.name}
                <button
                  onClick={() => onDelete(skill.id)}
                  className="opacity-60 hover:opacity-100 transition-opacity"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      ))}

      {skills.length === 0 && (
        <p className="text-sm text-gray-400 italic">No skills extracted.</p>
      )}
    </div>
  );
}
