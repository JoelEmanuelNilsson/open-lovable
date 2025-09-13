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
  log("convertOnce complete", { ms: Date.now() - t0, layers: layers?.length ?? 0 });
  return { builderJson, screenshotPngBase64 };
}
