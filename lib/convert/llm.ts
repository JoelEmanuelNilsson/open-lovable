import { log } from "@/lib/convert/utils";

/**
 * Placeholder LLM refinement. Returns input unchanged unless an
 * implementation is added. Safe-by-default.
 */
export async function refineBuilderJson(_url: string, builderJson: any): Promise<any> {
  const hasKey = Boolean(process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY);
  if (!hasKey) {
    log("LLM refine skipped (no API key)");
    return builderJson;
  }
  // Minimal pass-through for now. Hook up provider if desired.
  log("LLM refine placeholder (no-op)");
  return builderJson;
}

