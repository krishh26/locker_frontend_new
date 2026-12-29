import { parseNativeJsonFile } from "./native"
import { importPptxFile, MAX_PPTX_BYTES } from "./pptx"
import { importSvgAsImageDocument } from "./svg"
import { MAX_IMPORT_BYTES, type StudioImportError, type StudioImportFormat, type StudioImportResult } from "./types"

export type { StudioImportError, StudioImportFormat, StudioImportResult, StudioImportSummary } from "./types"
export { MAX_IMPORT_BYTES } from "./types"
export { MAX_PPTX_BYTES } from "./pptx"
export { parseCanvaUrl } from "./canva-url"
export { validateClientDocument, remintDocumentIds } from "./validate-document"
export { normalizeToStudioDocument } from "./normalize"
export { importNativeStudioDocument } from "./native"

const JSON_TYPES = new Set(["application/json", "text/json", ""])
const SVG_TYPES = new Set(["image/svg+xml", "image/svg", "text/xml", "application/xml", ""])

export function detectImportFormat(file: File): StudioImportFormat {
  const name = file.name.toLowerCase()
  if (name.endsWith(".json")) return "locker-studio-json"
  if (name.endsWith(".svg")) return "svg"
  if (name.endsWith(".pptx")) return "pptx"
  if (JSON_TYPES.has(file.type) && name.includes("json")) return "locker-studio-json"
  if (SVG_TYPES.has(file.type) && name.includes("svg")) return "svg"
  return "unsupported"
}

export async function importStudioTemplateFile(
  file: File,
  options: {
    preferredName?: string
  } = {},
): Promise<StudioImportResult | StudioImportError> {
  if (!file || file.size <= 0) {
    return { message: "Choose a template file to import." }
  }
  const format = detectImportFormat(file)
  const maxBytes = format === "pptx" ? MAX_PPTX_BYTES : MAX_IMPORT_BYTES
  if (file.size > maxBytes) {
    return { message: `File is too large. Maximum size is ${Math.round(maxBytes / (1024 * 1024))} MB.` }
  }

  if (format === "unsupported") {
    return {
      message: "Unsupported file type.",
      details: [
        "Supported: Locker Studio document (.json), SVG (.svg as a single image), and PowerPoint (.pptx).",
        "Fabric.js JSON, PDF, and flattened PNG/JPG are not editable template imports.",
      ],
    }
  }

  if (format === "locker-studio-json") {
    return parseNativeJsonFile(file, options.preferredName)
  }
  if (format === "pptx") {
    return importPptxFile(file, options.preferredName)
  }

  return importSvgAsImageDocument(file, options.preferredName)
}

export function isImportError(
  value: StudioImportResult | StudioImportError,
): value is StudioImportError {
  return "message" in value && !("document" in value)
}

/** Lightweight thumbnail from page background + counts (not a flattened design substitute). */
export function generateTemplateThumbnailDataUrl(result: StudioImportResult): string | undefined {
  if (typeof document === "undefined") return undefined
  const canvas = document.createElement("canvas")
  canvas.width = 480
  canvas.height = 320
  const ctx = canvas.getContext("2d")
  if (!ctx) return undefined
  const page = result.document.pages[0]
  ctx.fillStyle = page?.background || "#f8fafc"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = "rgba(15, 23, 42, 0.78)"
  ctx.fillRect(24, 24, canvas.width - 48, 72)
  ctx.fillStyle = "#ffffff"
  ctx.font = "600 22px Inter, Arial, sans-serif"
  ctx.fillText(result.document.name.slice(0, 36), 40, 68)
  ctx.fillStyle = "#0f172a"
  ctx.font = "14px Inter, Arial, sans-serif"
  const lines = [
    `${result.summary.width}×${result.summary.height}`,
    `${result.summary.pageCount} page(s)`,
    `${result.summary.textCount} text · ${result.summary.imageCount} image · ${result.summary.shapeCount} shape`,
    result.summary.format === "svg"
      ? "SVG imported as one image"
      : result.summary.format === "pptx"
        ? "PPTX converted to editable objects"
        : "Editable Locker Studio objects",
  ]
  lines.forEach((line, index) => {
    ctx.fillText(line, 40, 140 + index * 28)
  })
  return canvas.toDataURL("image/png")
}
