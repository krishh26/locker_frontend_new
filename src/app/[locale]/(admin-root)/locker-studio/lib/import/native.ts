import type { StudioImportError, StudioImportResult } from "./types"
import { normalizeToStudioDocument } from "./normalize"
import { remintDocumentIds, summarizeDocument, validateClientDocument } from "./validate-document"

function looksLikeFabric(value: unknown): boolean {
  if (!value || typeof value !== "object") return false
  const record = value as Record<string, unknown>
  if (Array.isArray(record.objects) && (record.version != null || record.clipPath != null)) return true
  if (typeof record.type === "string" && record.type.toLowerCase() === "canvas" && Array.isArray(record.objects)) {
    return true
  }
  // Common Claude/Fabric mistakes: top-level objects without pages
  if (Array.isArray(record.objects) && !Array.isArray(record.pages)) return true
  return false
}

function unsupportedFormatError(raw: unknown): StudioImportError | null {
  if (looksLikeFabric(raw)) {
    return {
      message: "Unsupported format: Fabric.js JSON",
      details: [
        "Locker Studio uses Konva with its own document schema (schemaVersion + pages).",
        "Do not generate Fabric.js canvas JSON (objects/version/clipPath).",
        "Generate Locker Studio JSON instead — see TEMPLATE_FORMAT.md and CLAUDE_PROMPT.md.",
      ],
    }
  }

  if (!raw || typeof raw !== "object") return null
  const record = raw as Record<string, unknown>

  if (Array.isArray(record.layers) && !Array.isArray(record.pages)) {
    return {
      message: "Unsupported format: design tool layers export",
      details: [
        "Expected a Locker Studio document with a pages array.",
        "Use schemaVersion: 1 and pages[].elements for text, image, and shape objects.",
      ],
    }
  }

  return null
}

export function importNativeStudioDocument(
  raw: unknown,
  preferredName?: string,
): StudioImportResult | StudioImportError {
  const unsupported = unsupportedFormatError(raw)
  if (unsupported) return unsupported

  const normalized = normalizeToStudioDocument(raw, preferredName)
  if ("error" in normalized) {
    return {
      message: normalized.error,
      details: normalized.details,
    }
  }

  const checked = validateClientDocument(normalized.document)
  if (!checked.ok) {
    return {
      message: "Normalized JSON still failed Locker Studio schema validation.",
      details: [
        ...checked.errors.slice(0, 12),
        "Required root fields: schemaVersion (1), id, name, pages.",
        "Elements must be type text | image | shape with numeric x,y,width,height,rotation,opacity,strokeWidth.",
      ],
    }
  }

  const document = remintDocumentIds(checked.document, preferredName)
  const warnings = [...normalized.notes]
  return {
    document,
    summary: summarizeDocument(document, "locker-studio-json", warnings),
  }
}

export async function parseNativeJsonFile(
  file: File,
  preferredName?: string,
): Promise<StudioImportResult | StudioImportError> {
  let text: string
  try {
    text = await file.text()
  } catch {
    return { message: "Could not read the selected file." }
  }

  let raw: unknown
  try {
    raw = JSON.parse(text) as unknown
  } catch {
    return {
      message: "The selected file is not valid JSON.",
      details: ["Export a .json Locker Studio document, not PDF/PNG/Fabric canvas JSON."],
    }
  }

  return importNativeStudioDocument(raw, preferredName || file.name.replace(/\.json$/i, ""))
}
