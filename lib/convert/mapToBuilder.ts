import { randomUUID } from "node:crypto";

type MaybeNumber = number | null | undefined;

type Rect = { x: number; y: number; width: number; height: number };

function rectFromLayer(layer: any): Rect {
  const r: any =
    layer?.box ??
    layer?.bounds ??
    layer?.absoluteBoundingBox ??
    layer?.rectangle ??
    layer?.frame ??
    {};
  const x = num(r.x) ?? num(r.left) ?? 0;
  const y = num(r.y) ?? num(r.top) ?? 0;
  const width = num(r.width) ?? (num(r.right) && num(r.left) ? Math.max(0, r.right - r.left) : 0);
  const height = num(r.height) ?? (num(r.bottom) && num(r.top) ? Math.max(0, r.bottom - r.top) : 0);
  return { x, y, width, height };
}

function num(v: MaybeNumber): number | undefined {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? n : undefined;
}

function px(n: MaybeNumber): string | undefined {
  const v = num(n);
  return typeof v === "number" ? `${Math.round(v)}px` : undefined;
}

function rgbaFrom(layer: any): string | undefined {
  // Try common color shapes: { r,g,b,a } in 0..1; or css string.
  const c = layer?.fill?.color || layer?.fills?.[0]?.color || layer?.color || null;
  if (!c) return undefined;
  if (typeof c === "string") return c;
  const r = Math.round((Number(c.r) || 0) * 255);
  const g = Math.round((Number(c.g) || 0) * 255);
  const b = Math.round((Number(c.b) || 0) * 255);
  const a = typeof c.a === "number" ? c.a : typeof c.opacity === "number" ? c.opacity : 1;
  return `rgba(${r}, ${g}, ${b}, ${a})`;
}

function layerKind(layer: any): "text" | "svg" | "box" {
  const t = String(layer?.type || layer?.kind || layer?.nodeType || "").toLowerCase();
  if (t.includes("text")) return "text";
  if (t.includes("svg")) return "svg";
  // Heuristic: layers with characters are text
  if (typeof layer?.characters === "string") return "text";
  // Layers with outerHTML that starts with <svg
  if (typeof layer?.outerHTML === "string" && /^\s*<svg[\s>]/i.test(layer.outerHTML)) return "svg";
  return "box";
}

function textFrom(layer: any): string {
  const raw = layer?.characters ?? layer?.text ?? layer?.name ?? "";
  return String(raw);
}

type BuilderBlock = {
  id: string;
  component: { name: string };
  options?: Record<string, any>;
  responsiveStyles?: { large?: Record<string, any> };
  meta?: Record<string, any>;
};

export function layersToBuilder(layers: any[], _opts?: { pageWidth?: number; pageHeight?: number }) {
  const blocks: BuilderBlock[] = [];

  for (const layer of layers || []) {
    const kind = layerKind(layer);
    const rect = rectFromLayer(layer);

    const baseStyles: Record<string, any> = {
      position: "absolute",
      left: px(rect.x),
      top: px(rect.y),
      width: px(rect.width),
      height: px(rect.height),
    };

    // Clean undefined
    for (const k of Object.keys(baseStyles)) if (baseStyles[k] === undefined) delete baseStyles[k];

    if (kind === "text") {
      const fontSize = num(layer?.fontSize ?? layer?.style?.fontSize);
      const lineHeight = num(layer?.lineHeightPx ?? layer?.style?.lineHeight);
      const letterSpacing = num(layer?.letterSpacing ?? layer?.style?.letterSpacing);
      const textAlign = layer?.textAlignHorizontal || layer?.style?.textAlign || undefined;
      const color = rgbaFrom(layer) || layer?.style?.color;

      const styles: Record<string, any> = { ...baseStyles };
      if (fontSize) styles.fontSize = `${Math.round(fontSize)}px`;
      if (lineHeight) styles.lineHeight = `${Math.round(lineHeight)}px`;
      if (letterSpacing) styles.letterSpacing = `${letterSpacing}px`;
      if (textAlign) styles.textAlign = String(textAlign).toLowerCase();
      if (color) styles.color = color;

      blocks.push({
        id: randomUUID(),
        component: { name: "Text" },
        options: { text: textFrom(layer) },
        responsiveStyles: { large: styles },
        meta: { source: "html-to-figma", kind: "text" },
      });
      continue;
    }

    if (kind === "svg") {
      const styles: Record<string, any> = { ...baseStyles };
      const outer = layer?.outerHTML || layer?.svg || "";
      blocks.push({
        id: randomUUID(),
        component: { name: "Embed" },
        options: { code: outer },
        responsiveStyles: { large: styles },
        meta: { source: "html-to-figma", kind: "svg" },
      });
      continue;
    }

    // box default
    const styles: Record<string, any> = { ...baseStyles };
    const bg = rgbaFrom(layer);
    if (bg) styles.backgroundColor = bg;
    blocks.push({
      id: randomUUID(),
      component: { name: "Box" },
      responsiveStyles: { large: styles },
      meta: { source: "html-to-figma", kind: "box" },
    });
  }

  return {
    model: "page",
    data: { blocks },
  };
}

