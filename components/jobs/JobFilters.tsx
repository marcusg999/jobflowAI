"use client";

interface FilterState {
  minScore: number;
  isRemote: boolean | null;
  employmentType: string;
}

interface JobFiltersProps {
  filters: FilterState;
  onChange: (filters: FilterState) => void;
}

export function JobFilters({ filters, onChange }: JobFiltersProps) {
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-4">
      <p className="text-sm font-semibold text-gray-700">Filters</p>

      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">
          Min match score: {filters.minScore}%
        </label>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={filters.minScore}
          onChange={(e) => onChange({ ...filters, minScore: parseInt(e.target.value) })}
          className="w-full accent-blue-600"
        />
        <div className="flex justify-between text-xs text-gray-400 mt-0.5">
          <span>0%</span><span>100%</span>
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Work type</label>
        <div className="flex gap-2">
          {[
            { label: "All", value: null },
            { label: "Remote", value: true },
            { label: "On-site", value: false },
          ].map(({ label, value }) => (
            <button
              key={label}
              onClick={() => onChange({ ...filters, isRemote: value })}
              className={`text-xs rounded-full px-3 py-1 border transition-colors ${
                filters.isRemote === value
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-600 border-gray-300 hover:border-blue-300"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-500 mb-1">Employment type</label>
        <select
          value={filters.employmentType}
          onChange={(e) => onChange({ ...filters, employmentType: e.target.value })}
          className="w-full text-sm rounded-lg border border-gray-300 px-2.5 py-1.5 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          <option value="">Any</option>
          <option value="full-time">Full-time</option>
          <option value="part-time">Part-time</option>
          <option value="contract">Contract</option>
          <option value="internship">Internship</option>
        </select>
      </div>

      {(filters.minScore > 0 || filters.isRemote !== null || filters.employmentType) && (
        <button
          onClick={() => onChange({ minScore: 0, isRemote: null, employmentType: "" })}
          className="text-xs text-blue-600 hover:underline"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
