import {
  PAGE_HEIGHT,
  PAGE_WIDTH,
  STUDIO_SCHEMA_VERSION,
  createId,
  type ElementAnimation,
  type FontStyle,
  type ImageElement,
  type ListStyle,
  type ShapeElement,
  type StudioDocument,
  type StudioElement,
  type StudioPage,
  type TextAlign,
  type TextCase,
} from "../document"

const PLACEHOLDER_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAYAAACNMs+9AAAAFUlEQVR42mNk+M9Qz0AEYBxVSF+FABJADveWkH6aAAAAAElFTkSuQmCC"

const SHAPE_ALIASES: Record<string, ShapeElement["shape"]> = {
  rect: "rect",
  rectangle: "rect",
  roundedrect: "rect",
  ellipse: "ellipse",
  circle: "ellipse",
  oval: "ellipse",
  line: "line",
  arrow: "arrow",
  triangle: "triangle",
  star: "star",
  polygon: "polygon",
  bubble: "bubble",
  cloud: "cloud",
}

const FONT_STYLES = new Set<FontStyle>(["normal", "bold", "italic", "bold italic"])
const ALIGNS = new Set<TextAlign>(["left", "center", "right", "justify"])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function asNumber(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN
  return Number.isFinite(n) ? n : fallback
}

function asString(value: unknown, fallback: string, max = 2000): string {
  if (typeof value !== "string") return fallback
  const trimmed = value.trim()
  if (!trimmed) return fallback
  return trimmed.slice(0, max)
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback
}

function normalizeShape(value: unknown): ShapeElement["shape"] {
  const key = String(value ?? "rect").toLowerCase().replace(/[\s_-]+/g, "")
  return SHAPE_ALIASES[key] ?? "rect"
}

function normalizeFontStyle(value: unknown): FontStyle {
  const raw = String(value ?? "normal").toLowerCase().trim()
  if (raw === "bolditalic" || raw === "italic bold") return "bold italic"
  if (FONT_STYLES.has(raw as FontStyle)) return raw as FontStyle
  if (raw.includes("bold") && raw.includes("italic")) return "bold italic"
  if (raw.includes("bold")) return "bold"
  if (raw.includes("italic")) return "italic"
  return "normal"
}

function normalizeAlign(value: unknown): TextAlign {
  const raw = String(value ?? "left").toLowerCase().trim() as TextAlign
  return ALIGNS.has(raw) ? raw : "left"
}

function normalizeImageSrc(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return PLACEHOLDER_PNG
  const src = value.trim()
  if (
    src === "placeholder" ||
    src === "about:blank" ||
    src.startsWith("http://") ||
    src.startsWith("file:")
  ) {
    return PLACEHOLDER_PNG
  }
  return src
}

function normalizeElement(raw: unknown, index: number): StudioElement | null {
  if (!isRecord(raw)) return null
  const type = String(raw.type ?? "").toLowerCase()
  if (type !== "text" && type !== "image" && type !== "shape") return null

  const base = {
    id: asString(raw.id, `el-${index + 1}`, 80),
    name: typeof raw.name === "string" ? raw.name.slice(0, 120) : undefined,
    x: asNumber(raw.x, 40),
    y: asNumber(raw.y, 40 + index * 24),
    width: asNumber(raw.width, type === "text" ? 320 : 200),
    height: asNumber(raw.height, type === "text" ? 48 : 120),
    rotation: asNumber(raw.rotation, 0),
    opacity: asNumber(raw.opacity, 1),
    fill: asString(raw.fill, type === "text" ? "#111827" : "#2563eb", 40),
    stroke: asString(raw.stroke, type === "text" ? "#111827" : "#1e3a8a", 40),
    strokeWidth: asNumber(raw.strokeWidth, 0),
    locked: typeof raw.locked === "boolean" ? raw.locked : undefined,
    hidden: typeof raw.hidden === "boolean" ? raw.hidden : undefined,
    groupId: typeof raw.groupId === "string" ? raw.groupId.slice(0, 80) : undefined,
    lockRatio: typeof raw.lockRatio === "boolean" ? raw.lockRatio : undefined,
    animation: (
      raw.animation === "none" || raw.animation === "fade" || raw.animation === "rise" || raw.animation === "pop"
        ? raw.animation
        : undefined
    ) as ElementAnimation | undefined,
  }

  if (type === "text") {
    return {
      ...base,
      type: "text",
      text: typeof raw.text === "string" ? raw.text.slice(0, 5000) : "Editable text",
      fontSize: asNumber(raw.fontSize, 24),
      fontFamily: /^[A-Za-z0-9][A-Za-z0-9 .'-]{0,78}$/.test(asString(raw.fontFamily, "Inter", 80))
        ? asString(raw.fontFamily, "Inter", 80)
        : "Inter",
      fontStyle: normalizeFontStyle(raw.fontStyle),
      underline: asBoolean(raw.underline, false),
      align: normalizeAlign(raw.align),
      lineHeight: typeof raw.lineHeight === "number" ? raw.lineHeight : undefined,
      letterSpacing: typeof raw.letterSpacing === "number" ? raw.letterSpacing : undefined,
      background: typeof raw.background === "string" ? raw.background : undefined,
      padding: typeof raw.padding === "number" ? raw.padding : undefined,
      cornerRadius: typeof raw.cornerRadius === "number" ? raw.cornerRadius : undefined,
      verticalAlign:
        raw.verticalAlign === "top" || raw.verticalAlign === "middle" || raw.verticalAlign === "bottom"
          ? raw.verticalAlign
          : undefined,
      wrap: raw.wrap === "word" || raw.wrap === "none" ? raw.wrap : undefined,
      strikethrough: typeof raw.strikethrough === "boolean" ? raw.strikethrough : undefined,
      shadowColor: typeof raw.shadowColor === "string" ? raw.shadowColor : undefined,
      shadowBlur: typeof raw.shadowBlur === "number" ? raw.shadowBlur : undefined,
      shadowOffsetX: typeof raw.shadowOffsetX === "number" ? raw.shadowOffsetX : undefined,
      shadowOffsetY: typeof raw.shadowOffsetY === "number" ? raw.shadowOffsetY : undefined,
      textCase: (
        raw.textCase === "none" || raw.textCase === "uppercase" || raw.textCase === "lowercase" || raw.textCase === "title"
          ? raw.textCase
          : undefined
      ) as TextCase | undefined,
      listStyle: (
        raw.listStyle === "none" || raw.listStyle === "bullet" || raw.listStyle === "numbered" || raw.listStyle === "dash"
          ? raw.listStyle
          : undefined
      ) as ListStyle | undefined,
    }
  }

  if (type === "image") {
    const isFrame = raw.isFrame === true
    const frame = (
      raw.frame === "rect" || raw.frame === "rounded" || raw.frame === "circle" || raw.frame === "ellipse"
      || raw.frame === "triangle" || raw.frame === "star" || raw.frame === "hexagon"
        ? raw.frame
        : undefined
    ) as ImageElement["frame"]
    return {
      ...base,
      type: "image",
      src: isFrame && (typeof raw.src !== "string" || raw.src.trim() === "") ? "" : normalizeImageSrc(raw.src),
      fit: raw.fit === "fill" || raw.fit === "contain" || raw.fit === "cover" ? raw.fit : "cover",
      flipX: typeof raw.flipX === "boolean" ? raw.flipX : undefined,
      flipY: typeof raw.flipY === "boolean" ? raw.flipY : undefined,
      cornerRadius: typeof raw.cornerRadius === "number" ? raw.cornerRadius : undefined,
      cropX: typeof raw.cropX === "number" ? raw.cropX : undefined,
      cropY: typeof raw.cropY === "number" ? raw.cropY : undefined,
      cropWidth: typeof raw.cropWidth === "number" ? raw.cropWidth : undefined,
      cropHeight: typeof raw.cropHeight === "number" ? raw.cropHeight : undefined,
      brightness: typeof raw.brightness === "number" ? raw.brightness : undefined,
      contrast: typeof raw.contrast === "number" ? raw.contrast : undefined,
      saturation: typeof raw.saturation === "number" ? raw.saturation : undefined,
      frame,
      isFrame: isFrame || undefined,
      imageOffsetX: typeof raw.imageOffsetX === "number" ? raw.imageOffsetX : undefined,
      imageOffsetY: typeof raw.imageOffsetY === "number" ? raw.imageOffsetY : undefined,
      imageScale: typeof raw.imageScale === "number" ? raw.imageScale : undefined,
    }
  }

  return {
    ...base,
    type: "shape",
    shape: normalizeShape(raw.shape),
    cornerRadius: asNumber(raw.cornerRadius, 0),
    sides: typeof raw.sides === "number" ? raw.sides : undefined,
    starPoints: typeof raw.starPoints === "number" ? raw.starPoints : undefined,
    dash: raw.dash === "solid" || raw.dash === "dashed" || raw.dash === "dotted" ? raw.dash : undefined,
    variant: typeof raw.variant === "number" ? raw.variant : undefined,
  }
}

function normalizePage(raw: unknown, index: number): StudioPage | null {
  if (!isRecord(raw)) return null
  const elementsRaw = Array.isArray(raw.elements) ? raw.elements : []
  const elements = elementsRaw
    .map((element, elementIndex) => normalizeElement(element, elementIndex))
    .filter((element): element is StudioElement => element !== null)

  return {
    id: asString(raw.id, `page-${index + 1}`, 80),
    name: asString(raw.name, `Page ${index + 1}`, 200),
    width: asNumber(raw.width, PAGE_WIDTH),
    height: asNumber(raw.height, PAGE_HEIGHT),
    background: asString(raw.background, "#ffffff", 40),
    backgroundImage: typeof raw.backgroundImage === "string" ? raw.backgroundImage : undefined,
    backgroundFit:
      raw.backgroundFit === "fill" || raw.backgroundFit === "contain" || raw.backgroundFit === "cover"
        ? raw.backgroundFit
        : undefined,
    backgroundPattern:
      raw.backgroundPattern === "dots" ||
      raw.backgroundPattern === "stripes" ||
      raw.backgroundPattern === "grid"
        ? raw.backgroundPattern
        : undefined,
    gradientFrom: typeof raw.gradientFrom === "string" ? raw.gradientFrom : undefined,
    gradientTo: typeof raw.gradientTo === "string" ? raw.gradientTo : undefined,
    guides: Array.isArray(raw.guides)
      ? raw.guides
          .filter(isRecord)
          .map((guide, guideIndex) => ({
            id: asString(guide.id, `guide-${index + 1}-${guideIndex + 1}`, 80),
            axis: guide.axis === "y" ? "y" : "x",
            position: asNumber(guide.position, 0),
          }))
      : undefined,
    elements,
  }
}

/**
 * Converts Claude-friendly / partially complete template JSON into the canonical
 * Locker Studio document before strict schema validation.
 */
export function normalizeToStudioDocument(
  input: unknown,
  preferredName?: string,
): { document: StudioDocument; notes: string[] } | { error: string; details: string[] } {
  if (!isRecord(input)) {
    return { error: "Document must be a JSON object.", details: [] }
  }

  const notes: string[] = []
  if (input.schemaVersion == null) {
    notes.push("schemaVersion was missing and defaulted to 1.")
  }
  if (typeof input.id !== "string" || !input.id.trim()) {
    notes.push("Document id was generated.")
  }

  const pagesRaw = Array.isArray(input.pages) ? input.pages : null
  if (!pagesRaw || pagesRaw.length < 1) {
    return {
      error: "Locker Studio documents require a non-empty pages array.",
      details: ["Expected { schemaVersion: 1, id, name, pages: [...] }"],
    }
  }

  const pages = pagesRaw
    .map((page, index) => normalizePage(page, index))
    .filter((page): page is StudioPage => page !== null)

  if (!pages.length) {
    return {
      error: "No valid pages were found after normalization.",
      details: ["Each page needs width, height, background and an elements array."],
    }
  }

  const dropped = pagesRaw.length - pages.length
  if (dropped > 0) notes.push(`${dropped} invalid page(s) were skipped.`)

  const totalElements = pages.reduce((sum, page) => sum + page.elements.length, 0)
  if (totalElements === 0) {
    notes.push("Imported document has no elements yet.")
  }

  const document: StudioDocument = {
    schemaVersion: STUDIO_SCHEMA_VERSION,
    id: asString(input.id, createId(), 80),
    name: preferredName?.trim() || asString(input.name, "Imported template", 200),
    pages,
  }

  return { document, notes }
}
