import { firecrawl } from "./client";

const MIN_CONTENT_LENGTH = 200;

export async function scrapeJobUrl(url: string): Promise<string> {
  let lastError: Error | null = null;
  const delays = [0, 2000, 4000, 8000];

  for (let attempt = 0; attempt < delays.length; attempt++) {
    if (delays[attempt] > 0) {
      await new Promise((r) => setTimeout(r, delays[attempt]));
    }

    try {
      const result = await firecrawl.scrapeUrl(url, {
        formats: ["markdown"],
        onlyMainContent: true,
      });

      const markdown = result.markdown ?? "";

      if (markdown.length < MIN_CONTENT_LENGTH) {
        throw new Error("content_too_short");
      }

      const lower = markdown.toLowerCase();
      if (lower.includes("sign in to view") || lower.includes("log in to apply") || lower.includes("please log in")) {
        throw new Error("login_wall_detected");
      }

      return markdown;
    } catch (err) {
      if (err instanceof Error && (err.message === "content_too_short" || err.message === "login_wall_detected")) {
        throw err;
      }
      lastError = err instanceof Error ? err : new Error(String(err));
      if (attempt < delays.length - 1) continue;
    }
  }

  throw lastError ?? new Error("scrape_failed");
}
