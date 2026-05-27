import PQueue from "p-queue";

// Module-level singleton — shared across invocations within the same serverless instance.
// concurrency: 3 stays within Firecrawl's burst rate limit.
export const scrapeQueue = new PQueue({ concurrency: 3 });
