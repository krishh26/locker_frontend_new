import {
  STUDIO_SCHEMA_VERSION,
  type StudioDocument,
  type StudioElement,
  type StudioPage,
} from "../document"
import { createId } from "../document"

const ELEMENT_TYPES = new Set(["text", "image", "shape"])
const SHAPES = new Set(["rect", "ellipse", "line", "arrow", "triangle", "star", "polygon", "bubble", "cloud"])
const ALIGNS = new Set(["left", "center", "right", "justify"])
const FONT_STYLES = new Set(["normal", "bold", "italic", "bold italic"])
const DATA_IMAGE = /^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=\s]+$/

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value)
}

export function isSafeImageSource(src: string): boolean {
  if (src.length < 8 || src.length > 7_000_000) return false
  const lower = src.trim().toLowerCase()
  if (
    lower.startsWith("javascript:") ||
    lower.startsWith("file:") ||
    lower.startsWith("data:image/svg") ||
    lower.startsWith("data:text") ||
    lower.includes("<script") ||
    lower.includes("<svg")
  ) {
    return false
  }
  if (lower.startsWith("data:")) return DATA_IMAGE.test(src.replace(/\s/g, ""))
  try {
    const url = new URL(src)
    if (url.protocol !== "https:") return false
    if (url.username || url.password) return false
    return true
  } catch {
    return false
  }
}

export type ClientValidation =
  | { ok: true; document: StudioDocument }
  | { ok: false; errors: string[] }

function requireString(value: unknown, path: string, errors: string[], max = 2000) {
  if (typeof value !== "string" || value.length === 0 || value.length > max) {
    errors.push(`${path}: expected a non-empty string`)
  }
}

function requireNumber(value: unknown, path: string, errors: string[]) {
  if (!isFiniteNumber(value)) errors.push(`${path}: expected a finite number`)
}

function validateElement(element: unknown, path: string, errors: string[]) {
  if (!isRecord(element) || typeof element.type !== "string" || !ELEMENT_TYPES.has(element.type)) {
    errors.push(`${path}: unknown element type`)
    return
  }
  requireString(element.id, `${path}.id`, errors, 80)
  ;["x", "y", "width", "height", "rotation", "opacity", "strokeWidth"].forEach((key) => {
    requireNumber(element[key], `${path}.${key}`, errors)
  })
  requireString(element.fill, `${path}.fill`, errors, 40)
  requireString(element.stroke, `${path}.stroke`, errors, 40)
  if (element.type === "text") {
    if (typeof element.text !== "string" || element.text.length > 5000) {
      errors.push(`${path}.text: text is missing or too long`)
    }
    requireNumber(element.fontSize, `${path}.fontSize`, errors)
    requireString(element.fontFamily, `${path}.fontFamily`, errors, 80)
    if (typeof element.fontFamily === "string" && !/^[A-Za-z0-9][A-Za-z0-9 .'-]{0,78}$/.test(element.fontFamily)) {
      errors.push(`${path}.fontFamily: unsupported font family`)
    }
    if (!FONT_STYLES.has(String(element.fontStyle))) errors.push(`${path}.fontStyle: unsupported`)
    if (typeof element.underline !== "boolean") errors.push(`${path}.underline: must be boolean`)
    if (!ALIGNS.has(String(element.align))) errors.push(`${path}.align: unsupported`)
  }
  if (element.type === "image") {
    const emptyFrame = element.isFrame === true && element.src === ""
    if (typeof element.src !== "string" || (!emptyFrame && !isSafeImageSource(element.src))) {
      errors.push(`${path}.src: image source must be https or a bitmap data URL`)
    }
  }
  if (element.type === "shape" && !SHAPES.has(String(element.shape))) {
    errors.push(`${path}.shape: unsupported shape`)
  }
}

function validatePage(page: unknown, path: string, errors: string[]) {
  if (!isRecord(page)) {
    errors.push(`${path}: page must be an object`)
    return
  }
  requireString(page.id, `${path}.id`, errors, 80)
  requireString(page.name, `${path}.name`, errors, 200)
  requireNumber(page.width, `${path}.width`, errors)
  requireNumber(page.height, `${path}.height`, errors)
  if (page.background !== undefined) requireString(page.background, `${path}.background`, errors, 40)
  if (!Array.isArray(page.elements) || page.elements.length > 200) {
    errors.push(`${path}.elements: expected an array of at most 200 items`)
    return
  }
  page.elements.forEach((element, index) => validateElement(element, `${path}.elements[${index}]`, errors))
}

/** Remint ids so imported templates never collide with existing designs. Preserves group membership. */
export function remintDocumentIds(document: StudioDocument, name?: string): StudioDocument {
  return {
    ...document,
    id: createId(),
    name: name?.trim() || document.name,
    pages: document.pages.map((page) => {
      const groupMap = new Map<string, string>()
      const elements = page.elements.map((element) => {
        const nextId = createId()
        let groupId = element.groupId
        if (groupId) {
          const mapped = groupMap.get(groupId) ?? createId()
          groupMap.set(groupId, mapped)
          groupId = mapped
        }
        return {
          ...element,
          id: nextId,
          ...(groupId ? { groupId } : {}),
        }
      }) as StudioElement[]
      return {
        ...page,
        id: createId(),
        guides: page.guides?.map((guide) => ({ ...guide, id: createId() })),
        elements,
      }
    }),
  }
}

export function validateClientDocument(input: unknown): ClientValidation {
  const errors: string[] = []
  if (!isRecord(input)) return { ok: false, errors: ["Document must be an object"] }
  if (input.schemaVersion !== STUDIO_SCHEMA_VERSION) {
    errors.push(`Unsupported schemaVersion. Expected ${STUDIO_SCHEMA_VERSION}`)
  }
  requireString(input.id, "id", errors, 80)
  requireString(input.name, "name", errors, 200)
  if (!Array.isArray(input.pages) || input.pages.length < 1 || input.pages.length > 40) {
    errors.push("Document needs between 1 and 40 pages")
  } else {
    input.pages.forEach((page, index) => validatePage(page, `pages[${index}]`, errors))
  }
  if (errors.length) return { ok: false, errors }
  return { ok: true, document: input as unknown as StudioDocument }
}

export function summarizeDocument(
  document: StudioDocument,
  format: "locker-studio-json" | "svg" | "pptx",
  warnings: string[] = [],
) {
  const first = document.pages[0]
  let textCount = 0
  let imageCount = 0
  let shapeCount = 0
  for (const page of document.pages) {
    for (const element of page.elements) {
      if (element.type === "text") textCount += 1
      else if (element.type === "image") imageCount += 1
      else if (element.type === "shape") shapeCount += 1
    }
  }
  return {
    format,
    pageCount: document.pages.length,
    textCount,
    imageCount,
    shapeCount,
    width: first?.width ?? 794,
    height: first?.height ?? 1123,
    warnings,
  }
}

export function isStudioPageLike(value: unknown): value is StudioPage {
  return isRecord(value) && Array.isArray(value.elements)
}
