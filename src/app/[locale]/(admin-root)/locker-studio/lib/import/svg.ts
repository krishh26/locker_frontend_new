import {
  STUDIO_SCHEMA_VERSION,
  createDocument,
  createId,
  createImageElement,
  createPage,
  type StudioDocument,
} from "../document"
import type { StudioImportError, StudioImportResult } from "./types"
import { summarizeDocument } from "./validate-document"

export function sanitizeSvgMarkup(raw: string): string | null {
  const trimmed = raw.trim()
  if (!trimmed.toLowerCase().includes("<svg")) return null
  const lower = trimmed.toLowerCase()
  if (
    lower.includes("<script") ||
    lower.includes("javascript:") ||
    lower.includes("<foreignobject") ||
    /\son[a-z]+\s*=/i.test(trimmed)
  ) {
    return null
  }
  return trimmed
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
}

function parseSvgSize(svg: string): { width: number; height: number } {
  const viewBox = svg.match(/viewBox\s*=\s*["']([^"']+)["']/i)
  if (viewBox) {
    const parts = viewBox[1].trim().split(/[\s,]+/).map(Number)
    if (parts.length === 4 && parts.every(Number.isFinite) && parts[2] > 0 && parts[3] > 0) {
      return {
        width: Math.min(2000, Math.max(100, Math.round(parts[2]))),
        height: Math.min(2000, Math.max(100, Math.round(parts[3]))),
      }
    }
  }
  const widthMatch = svg.match(/\bwidth\s*=\s*["']?([\d.]+)/i)
  const heightMatch = svg.match(/\bheight\s*=\s*["']?([\d.]+)/i)
  const width = widthMatch ? Number(widthMatch[1]) : 794
  const height = heightMatch ? Number(heightMatch[1]) : 1123
  return {
    width: Number.isFinite(width) ? Math.min(2000, Math.max(100, Math.round(width))) : 794,
    height: Number.isFinite(height) ? Math.min(2000, Math.max(100, Math.round(height))) : 1123,
  }
}

async function rasterizeSvgToPngDataUrl(svg: string, width: number, height: number): Promise<string> {
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" })
  const objectUrl = URL.createObjectURL(blob)
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error("Could not render SVG"))
      img.src = objectUrl
    })
    const canvas = document.createElement("canvas")
    canvas.width = width
    canvas.height = height
    const ctx = canvas.getContext("2d")
    if (!ctx) throw new Error("Could not create canvas")
    ctx.fillStyle = "#ffffff"
    ctx.fillRect(0, 0, width, height)
    ctx.drawImage(image, 0, 0, width, height)
    return canvas.toDataURL("image/png")
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

/**
 * Imports SVG as one image object (rasterized PNG). Sub-elements are not separately editable.
 */
export async function importSvgAsImageDocument(
  file: File,
  preferredName?: string,
): Promise<StudioImportResult | StudioImportError> {
  let raw: string
  try {
    raw = await file.text()
  } catch {
    return { message: "Could not read the SVG file." }
  }

  const sanitized = sanitizeSvgMarkup(raw)
  if (!sanitized) {
    return {
      message: "This SVG could not be imported safely.",
      details: [
        "The file must contain an <svg> root.",
        "Scripts, event handlers and javascript: links are blocked.",
      ],
    }
  }

  const size = parseSvgSize(sanitized)
  let src: string
  try {
    src = await rasterizeSvgToPngDataUrl(sanitized, size.width, size.height)
  } catch {
    return {
      message: "Could not convert this SVG into an image for the editor.",
      details: ["The SVG may reference external resources that are blocked for security."],
    }
  }

  const name = preferredName?.trim() || file.name.replace(/\.svg$/i, "") || "Imported SVG"
  const inset = 40
  const image = createImageElement(src, {
    id: createId(),
    name: "Imported SVG",
    x: inset,
    y: inset,
    width: Math.max(40, size.width - inset * 2),
    height: Math.max(40, size.height - inset * 2),
    fit: "contain",
  })

  const page = createPage(1, {
    name: "Page 1",
    width: size.width,
    height: size.height,
    background: "#ffffff",
    elements: [image],
  })

  const documentModel: StudioDocument = {
    ...createDocument(),
    schemaVersion: STUDIO_SCHEMA_VERSION,
    id: createId(),
    name,
    pages: [page],
  }

  return {
    document: documentModel,
    summary: summarizeDocument(documentModel, "svg", [
      "SVG is imported as one image object (rasterized). Paths and text inside the SVG are not separately editable.",
    ]),
  }
}
