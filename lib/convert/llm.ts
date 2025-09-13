import { log } from "@/lib/convert/utils";

type CodegenOpts = {
  url: string;
  screenshotPngBase64?: string;
};

/**
 * Generate React + Tailwind code from a Builder JSON using an LLM.
 * Returns a single file's code (e.g., contents for src/App.jsx).
 * If no provider key is present, returns null to indicate skip.
 */
export async function generateReactTailwindFromBuilder(
  builderJson: any,
  opts: CodegenOpts
): Promise<string | null> {
  const hasOpenAI = Boolean(process.env.OPENAI_API_KEY);
  const hasAny = hasOpenAI || Boolean(process.env.GROQ_API_KEY || process.env.GEMINI_API_KEY || process.env.ANTHROPIC_API_KEY);
  if (!hasAny) {
    log("LLM codegen skipped (no API key)");
    return null;
  }

  const modelId = process.env.CODEGEN_MODEL?.trim() || "gpt-5"; // OpenAI default per product choice

  try {
    // Prefer OpenAI via AI SDK
    if (hasOpenAI) {
      const { generateText } = await import("ai");
      const { openai } = await import("@ai-sdk/openai");

      const system = [
        "You generate 1:1 visual replicas in React + Tailwind.",
        "Return only complete code for a single file (src/App.jsx).",
        "No prose, no explanations, no ellipses. Do not truncate.",
        "Preserve all visible text and links (href, alt).",
        "Match typography, spacing, colors, alignment. Absolute positioning is allowed when necessary.",
        "Do not change content or invent new content.",
      ].join(" ");

      const promptParts: string[] = [];
      promptParts.push(`Source URL: ${opts.url}`);
      if (opts.screenshotPngBase64) {
        promptParts.push("A small screenshot data URL may be provided for parity hints.");
      }
      promptParts.push(
        "Create a one-to-one replica in React + Tailwind using a single top-level component App.jsx (export default)."
      );
      promptParts.push("Output only the file content, no wrappers.");
      promptParts.push("builderJson follows (stringified JSON):\n\n" + JSON.stringify(builderJson));

      const { text } = await generateText({
        model: openai(modelId),
        temperature: 0,
        system,
        prompt: promptParts.join("\n\n"),
      });

      return text?.trim() || null;
    }

    // Fallbacks for other providers could be added here if desired.
    log("LLM codegen: OpenAI not configured; skipping");
    return null;
  } catch (e: any) {
    log("LLM codegen error", e?.message || e);
    return null;
  }
}
