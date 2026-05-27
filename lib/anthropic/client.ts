import Anthropic from "@anthropic-ai/sdk";

// Singleton — instantiated once at module load per serverless invocation.
export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

export const GENERATION_MODEL = "claude-sonnet-4-6";
