import { getEnv, log } from "@/lib/convert/utils";
import { renderAndCapture } from "@/lib/convert/browser";
import { layersToBuilder } from "@/lib/convert/mapToBuilder";

export class ConvertLimitError extends Error {
  statusCode = 413 as const;
}

export async function convertOnce(url: string): Promise<{ builderJson: any; screenshotPngBase64?: string }> {
  const env = getEnv();
  const t0 = Date.now();
  const { layers, screenshotPngBase64 } = await renderAndCapture(url);

  if (Array.isArray(layers) && layers.length > env.maxLayers) {
    throw new ConvertLimitError(`max layers exceeded: ${layers.length} > ${env.maxLayers}`);
  }

  const builderJson = layersToBuilder(layers);
  const bytes = Buffer.byteLength(JSON.stringify(builderJson), "utf8");
  const kb = Math.ceil(bytes / 1024);
  if (kb > env.maxJsonKB) {
    throw new ConvertLimitError(`builder JSON too large: ${kb}KB > ${env.maxJsonKB}KB`);
  }

  log("convertOnce complete", { ms: Date.now() - t0, layers: layers?.length ?? 0, kb });
  return { builderJson, screenshotPngBase64 };
}

