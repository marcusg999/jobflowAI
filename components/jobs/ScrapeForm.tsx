"use client";

import { useState } from "react";
import { Plus, X, Loader2 } from "lucide-react";
import type { ScrapeResponse } from "@/types/jobs";

interface ScrapeFormProps {
  profileId: string;
  onComplete: (result: ScrapeResponse) => void;
}

export function ScrapeForm({ profileId, onComplete }: ScrapeFormProps) {
  const [urls, setUrls] = useState<string[]>([""]);
  const [autoScore, setAutoScore] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateUrl(index: number, value: string) {
    setUrls((prev) => prev.map((u, i) => (i === index ? value : u)));
  }

  function addUrl() {
    if (urls.length < 10) setUrls((prev) => [...prev, ""]);
  }

  function removeUrl(index: number) {
    setUrls((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const validUrls = urls.map((u) => u.trim()).filter(Boolean);
    if (!validUrls.length) return;

    setIsLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/jobs/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ urls: validUrls, profile_id: profileId, auto_score: autoScore }),
      });

      if (!res.ok) {
        const body = await res.json();
        throw new Error(body.error ?? "Scrape failed");
      }

      const result = await res.json();
      onComplete(result);
      setUrls([""]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
      <h3 className="text-sm font-semibold text-gray-800">Add job listings</h3>

      <div className="space-y-2">
        {urls.map((url, i) => (
          <div key={i} className="flex gap-2">
            <input
              type="url"
              value={url}
              onChange={(e) => updateUrl(i, e.target.value)}
              placeholder="https://jobs.lever.co/company/job-id"
              className="flex-1 rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            {urls.length > 1 && (
              <button type="button" onClick={() => removeUrl(i)} className="text-gray-400 hover:text-gray-600">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        ))}
      </div>

      {urls.length < 10 && (
        <button
          type="button"
          onClick={addUrl}
          className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700"
        >
          <Plus className="w-4 h-4" />
          Add URL
        </button>
      )}

      <label className="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={autoScore}
          onChange={(e) => setAutoScore(e.target.checked)}
          className="rounded"
        />
        <span className="text-sm text-gray-700">Auto-score against my profile after scraping</span>
      </label>

      {error && <p className="text-xs text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={isLoading || !urls.some((u) => u.trim())}
        className="w-full bg-blue-600 text-white rounded-lg px-4 py-2 text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
      >
        {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
        {isLoading ? "Scraping…" : "Scrape jobs"}
      </button>
    </form>
  );
}
