import JSZip from "jszip"
import {
  STUDIO_SCHEMA_VERSION,
  createId,
  createImageElement,
  createShapeElement,
  createTextElement,
  type ShapeElement,
  type StudioDocument,
  type StudioElement,
  type StudioPage,
  type TextAlign,
} from "../document"
import type { StudioImportError, StudioImportResult } from "./types"
import { attrNumber, child, childrenNamed, findAll, parseXml, type XmlNode } from "./xml"
import { summarizeDocument, validateClientDocument } from "./validate-document"

export const MAX_PPTX_BYTES = 25 * 1024 * 1024
const MAX_ZIP_FILES = 400
const EMU_PER_PX = 9525
const MAX_PAGES = 40
const MAX_ELEMENTS = 200

type RelMap = Record<string, string>

type Box = { x: number; y: number; width: number; height: number; rotation: number }

function emuToPx(value: number): number {
  return Math.round(value / EMU_PER_PX)
}

function clampSize(value: number, fallback: number): number {
  if (!Number.isFinite(value) || value <= 0) return fallback
  return Math.min(4000, Math.max(1, Math.round(value)))
}

function safeZipPath(path: string): string | null {
  const normalized = path.replace(/\\/g, "/").replace(/^\/+/, "")
  if (!normalized || normalized.includes("..") || normalized.startsWith("/")) return null
  return normalized
}

function mimeFromName(name: string): string | null {
  const lower = name.toLowerCase()
  if (lower.endsWith(".png")) return "image/png"
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg"
  if (lower.endsWith(".gif")) return "image/gif"
  if (lower.endsWith(".webp")) return "image/webp"
  return null
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ""
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  if (typeof btoa === "function") return btoa(binary)
  return Buffer.from(bytes).toString("base64")
}

function colorFrom(node: XmlNode | undefined, fallback: string): string {
  if (!node) return fallback
  const srgb = findAll(node, "srgbClr")[0]
  if (srgb?.attrs.val && /^[0-9a-fA-F]{6}$/.test(srgb.attrs.val)) {
    return `#${srgb.attrs.val.toLowerCase()}`
  }
  const scheme = findAll(node, "schemeClr")[0]?.attrs.val
  if (scheme === "lt1" || scheme === "bg1") return "#ffffff"
  if (scheme === "dk1" || scheme === "tx1") return "#111827"
  if (scheme === "accent1") return "#2563eb"
  return fallback
}

function readBox(spPr: XmlNode | undefined, fallback: Box): Box {
  const xfrm = child(spPr, "xfrm")
  const off = child(xfrm, "off")
  const ext = child(xfrm, "ext")
  const rotation = attrNumber(xfrm, "rot", 0) / 60000
  return {
    x: emuToPx(attrNumber(off, "x", fallback.x * EMU_PER_PX)),
    y: emuToPx(attrNumber(off, "y", fallback.y * EMU_PER_PX)),
    width: Math.max(1, emuToPx(attrNumber(ext, "cx", fallback.width * EMU_PER_PX))),
    height: Math.max(1, emuToPx(attrNumber(ext, "cy", fallback.height * EMU_PER_PX))),
    rotation: Number.isFinite(rotation) ? rotation : 0,
  }
}

function mapShape(prst: string | undefined): ShapeElement["shape"] | null {
  switch ((prst ?? "").toLowerCase()) {
    case "rect":
    case "roundrect":
    case "snip1rect":
    case "snip2samerect":
      return "rect"
    case "ellipse":
      return "ellipse"
    case "triangle":
    case "rttriangle":
      return "triangle"
    case "line":
    case "straightconnector1":
      return "line"
    case "rightarrow":
    case "leftarrow":
    case "uparrow":
    case "downarrow":
    case "stripedrightarrow":
      return "arrow"
    case "star5":
    case "star4":
    case "star6":
      return "star"
    case "pentagon":
    case "hexagon":
    case "heptagon":
    case "octagon":
      return "polygon"
    case "wedgeellipsecallout":
    case "wedgerectcallout":
    case "cloudcallout":
      return "bubble"
    case "cloud":
      return "cloud"
    default:
      return prst ? "rect" : null
  }
}

function textFromTxBody(txBody: XmlNode | undefined): {
  text: string
  fontSize: number
  fontFamily: string
  bold: boolean
  italic: boolean
  underline: boolean
  align: TextAlign
  fill: string
} {
  const paragraphs = childrenNamed(txBody, "p")
  const lines: string[] = []
  let fontSize = 18
  let fontFamily = "Arial"
  let bold = false
  let italic = false
  let underline = false
  let align: TextAlign = "left"
  let fill = "#111827"

  paragraphs.forEach((paragraph, index) => {
    const pPr = child(paragraph, "pPr")
    const algn = pPr?.attrs.algn
    if (index === 0) {
      if (algn === "ctr") align = "center"
      else if (algn === "r") align = "right"
      else if (algn === "just") align = "justify"
    }
    const runs = childrenNamed(paragraph, "r")
    const parts: string[] = []
    runs.forEach((run, runIndex) => {
      const rPr = child(run, "rPr")
      if (index === 0 && runIndex === 0 && rPr) {
        const sz = attrNumber(rPr, "sz", 1800)
        fontSize = Math.max(8, Math.round(sz / 100))
        bold = rPr.attrs.b === "1" || rPr.attrs.b === "true"
        italic = rPr.attrs.i === "1" || rPr.attrs.i === "true"
        underline = Boolean(rPr.attrs.u && rPr.attrs.u !== "none")
        const latin = child(rPr, "latin")
        if (latin?.attrs.typeface) fontFamily = latin.attrs.typeface.slice(0, 80)
        fill = colorFrom(child(rPr, "solidFill"), fill)
      }
      parts.push(child(run, "t")?.text ?? "")
    })
    if (!runs.length) {
      const direct = child(paragraph, "t")?.text
      if (direct) parts.push(direct)
    }
    lines.push(parts.join(""))
  })

  return {
    text: lines.join("\n").slice(0, 5000),
    fontSize,
    fontFamily,
    bold,
    italic,
    underline,
    align,
    fill,
  }
}

function fontStyle(bold: boolean, italic: boolean) {
  if (bold && italic) return "bold italic" as const
  if (bold) return "bold" as const
  if (italic) return "italic" as const
  return "normal" as const
}

async function readRels(zip: JSZip, path: string): Promise<RelMap> {
  const file = zip.file(path)
  if (!file) return {}
  const xml = parseXml(await file.async("string"))
  const rels: RelMap = {}
  for (const rel of childrenNamed(xml, "Relationship")) {
    if (rel.attrs.Id && rel.attrs.Target) rels[rel.attrs.Id] = rel.attrs.Target
  }
  return rels
}

function resolveTarget(baseDir: string, target: string): string | null {
  if (/^https?:/i.test(target) || target.startsWith("file:")) return null
  const joined = target.startsWith("/")
    ? target.slice(1)
    : `${baseDir.replace(/\/?$/, "/")}${target}`.replace(/\/\.\//g, "/")
  const parts: string[] = []
  for (const part of joined.split("/")) {
    if (!part || part === ".") continue
    if (part === "..") parts.pop()
    else parts.push(part)
  }
  return safeZipPath(parts.join("/"))
}

async function mediaDataUrl(zip: JSZip, path: string, warnings: string[]): Promise<string | null> {
  const mime = mimeFromName(path)
  if (!mime) {
    warnings.push(`Skipped unsupported image type: ${path.split("/").pop()}`)
    return null
  }
  const file = zip.file(path)
  if (!file) {
    warnings.push(`Missing embedded image: ${path.split("/").pop()}`)
    return null
  }
  const bytes = await file.async("uint8array")
  if (bytes.byteLength > 7_000_000) {
    warnings.push(`Skipped image larger than 7 MB: ${path.split("/").pop()}`)
    return null
  }
  return `data:${mime};base64,${bytesToBase64(bytes)}`
}

function slideBackground(slide: XmlNode | null): string {
  const bg = child(child(slide, "cSld"), "bg")
  return colorFrom(bg, "#ffffff")
}

async function convertShapeTree(
  tree: XmlNode | undefined,
  zip: JSZip,
  rels: RelMap,
  slideDir: string,
  warnings: string[],
  elements: StudioElement[],
  offset: { x: number; y: number } = { x: 0, y: 0 },
) {
  if (!tree) return
  for (const node of tree.children) {
    if (elements.length >= MAX_ELEMENTS) {
      warnings.push(`Stopped after ${MAX_ELEMENTS} objects on one slide.`)
      return
    }
    if (node.name === "nvGrpSpPr" || node.name === "grpSpPr") continue
    if (node.name === "grpSp") {
      const grpSpPr = child(node, "grpSpPr")
      const box = readBox(grpSpPr, { x: 0, y: 0, width: 1, height: 1, rotation: 0 })
      await convertShapeTree(node, zip, rels, slideDir, warnings, elements, {
        x: offset.x + box.x,
        y: offset.y + box.y,
      })
      continue
    }
    if (node.name === "pic") {
      const box = readBox(child(node, "spPr"), { x: 40, y: 40, width: 240, height: 160, rotation: 0 })
      const blip = findAll(node, "blip")[0]
      const embed = blip?.attrs.embed
      const target = embed ? rels[embed] : undefined
      const mediaPath = target ? resolveTarget(slideDir, target) : null
      const src = mediaPath ? await mediaDataUrl(zip, mediaPath, warnings) : null
      if (!src) {
        warnings.push("A picture could not be imported and was skipped.")
        continue
      }
      elements.push(
        createImageElement(src, {
          x: offset.x + box.x,
          y: offset.y + box.y,
          width: box.width,
          height: box.height,
          rotation: box.rotation,
          fit: "fill",
        }),
      )
      continue
    }
    if (node.name === "cxnSp") {
      const box = readBox(child(node, "spPr"), { x: 40, y: 40, width: 160, height: 8, rotation: 0 })
      const prst = child(child(node, "spPr"), "prstGeom")?.attrs.prst
      const shape = mapShape(prst) ?? "line"
      const stroke = colorFrom(child(child(node, "spPr"), "ln"), "#111827")
      elements.push(
        createShapeElement(shape === "arrow" ? "arrow" : "line", {
          x: offset.x + box.x,
          y: offset.y + box.y,
          width: box.width,
          height: Math.max(2, box.height),
          rotation: box.rotation,
          fill: stroke,
          stroke,
          strokeWidth: 2,
        }),
      )
      continue
    }
    if (node.name === "graphicFrame") {
      warnings.push("Skipped a table, chart, or embedded object that Locker Studio cannot edit natively.")
      continue
    }
    if (node.name !== "sp") {
      if (node.name !== "extLst") {
        warnings.push(`Skipped unsupported slide object: ${node.name}`)
      }
      continue
    }

    const nvSpPr = child(node, "nvSpPr")
    const nvPr = child(nvSpPr, "nvPr")
    if (child(nvPr, "ph") && !child(node, "txBody") && !child(child(node, "spPr"), "solidFill")) {
      continue
    }
    const spPr = child(node, "spPr")
    const box = readBox(spPr, { x: 40, y: 40, width: 240, height: 80, rotation: 0 })
    const txBody = child(node, "txBody")
    const parsedText = textFromTxBody(txBody)
    const prst = child(spPr, "prstGeom")?.attrs.prst
    const mapped = mapShape(prst)
    const fillNode = child(spPr, "solidFill")
    const noFill = Boolean(child(spPr, "noFill"))
    const fill = noFill ? "transparent" : colorFrom(fillNode, mapped ? "#2563eb" : "transparent")
    const stroke = colorFrom(child(spPr, "ln"), "#1e3a8a")
    const strokeWidth = child(spPr, "ln") ? Math.max(0, emuToPx(attrNumber(child(spPr, "ln"), "w", 0))) : 0

    if (parsedText.text.trim()) {
      elements.push(
        createTextElement({
          text: parsedText.text,
          x: offset.x + box.x,
          y: offset.y + box.y,
          width: box.width,
          height: box.height,
          rotation: box.rotation,
          fill: parsedText.fill,
          fontSize: parsedText.fontSize,
          fontFamily: parsedText.fontFamily,
          fontStyle: fontStyle(parsedText.bold, parsedText.italic),
          underline: parsedText.underline,
          align: parsedText.align,
        }),
      )
      if (mapped && fill !== "transparent" && fillNode) {
        elements.push(
          createShapeElement(mapped, {
            x: offset.x + box.x,
            y: offset.y + box.y,
            width: box.width,
            height: box.height,
            rotation: box.rotation,
            fill,
            stroke,
            strokeWidth,
            cornerRadius: prst === "roundRect" ? 12 : 0,
          }),
        )
        const text = elements.pop()
        const shape = elements.pop()
        if (shape) elements.push(shape)
        if (text) elements.push(text)
      }
      continue
    }

    if (mapped) {
      if (prst && mapShape(prst) === "rect" && !["rect", "roundRect", "snip1Rect", "snip2SameRect"].includes(prst)) {
        warnings.push(`Mapped unsupported shape "${prst}" to a rectangle.`)
      }
      elements.push(
        createShapeElement(mapped, {
          x: offset.x + box.x,
          y: offset.y + box.y,
          width: box.width,
          height: box.height,
          rotation: box.rotation,
          fill: fill === "transparent" ? "#2563eb" : fill,
          stroke,
          strokeWidth,
          cornerRadius: prst === "roundRect" ? 12 : mapped === "rect" ? 0 : 0,
          sides: mapped === "polygon" ? 6 : undefined,
        }),
      )
      continue
    }

    warnings.push("Skipped a slide object with no supported text, image, or shape.")
  }
}

function slideOrder(presentation: XmlNode | null, rels: RelMap): string[] {
  const ids = findAll(child(presentation, "sldIdLst"), "sldId")
  const paths: string[] = []
  for (const id of ids) {
    const relId = id.attrs["r:id"]
    const target = relId ? rels[relId] : undefined
    const path = target ? resolveTarget("ppt", target) : null
    if (path) paths.push(path)
  }
  return paths
}

export async function importPptxFile(
  file: File,
  preferredName?: string,
): Promise<StudioImportResult | StudioImportError> {
  if (!file || file.size <= 0) return { message: "Choose a PPTX file to import." }
  if (file.size > MAX_PPTX_BYTES) {
    return { message: `PPTX is too large. Maximum size is ${Math.round(MAX_PPTX_BYTES / (1024 * 1024))} MB.` }
  }
  const name = file.name.toLowerCase()
  if (!name.endsWith(".pptx")) {
    return {
      message: "Upload a PowerPoint .pptx file.",
      details: ["Canva: Share → Download → PPTX. Older .ppt files are not supported."],
    }
  }

  let zip: JSZip
  try {
    zip = await JSZip.loadAsync(await file.arrayBuffer())
  } catch {
    return { message: "The PPTX file could not be opened. It may be corrupt or not a real .pptx archive." }
  }

  const names = Object.keys(zip.files)
  if (names.length > MAX_ZIP_FILES) {
    return { message: "The PPTX archive contains too many files to import safely." }
  }
  if (names.some((entry) => !safeZipPath(entry))) {
    return { message: "The PPTX archive contains unsafe file paths." }
  }
  if (!zip.file("[Content_Types].xml") || !zip.file("ppt/presentation.xml")) {
    return { message: "This file is not a valid PPTX presentation." }
  }

  const warnings: string[] = []
  const presentation = parseXml(await zip.file("ppt/presentation.xml")!.async("string"))
  const presentationRels = await readRels(zip, "ppt/_rels/presentation.xml.rels")
  const sldSz = child(presentation, "sldSz")
  const width = clampSize(emuToPx(attrNumber(sldSz, "cx", 12192000)), 1280)
  const height = clampSize(emuToPx(attrNumber(sldSz, "cy", 6858000)), 720)

  let slidePaths = slideOrder(presentation, presentationRels)
  if (!slidePaths.length) {
    slidePaths = names
      .filter((entry) => /^ppt\/slides\/slide\d+\.xml$/i.test(entry))
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }))
  }
  if (!slidePaths.length) return { message: "The PPTX file has no slides." }
  if (slidePaths.length > MAX_PAGES) {
    warnings.push(`Only the first ${MAX_PAGES} slides were imported.`)
    slidePaths = slidePaths.slice(0, MAX_PAGES)
  }

  const pages: StudioPage[] = []
  for (let index = 0; index < slidePaths.length; index += 1) {
    const slidePath = slidePaths[index]
    const slideFile = zip.file(slidePath)
    if (!slideFile) {
      warnings.push(`Slide ${index + 1} is missing from the archive.`)
      continue
    }
    const slide = parseXml(await slideFile.async("string"))
    const relsPath = slidePath.replace("ppt/slides/", "ppt/slides/_rels/") + ".rels"
    const rels = await readRels(zip, relsPath)
    const elements: StudioElement[] = []
    await convertShapeTree(child(child(slide, "cSld"), "spTree"), zip, rels, "ppt/slides", warnings, elements)
    if (elements.length === 1 && elements[0].type === "image") {
      warnings.push(
        `Slide ${index + 1} contains a single picture. If Canva exported a flattened slide, text on that slide will not be separately editable.`,
      )
    }
    pages.push({
      id: createId(),
      name: `Slide ${index + 1}`,
      width,
      height,
      background: slideBackground(slide),
      elements,
    })
  }

  if (!pages.length) return { message: "No slides could be converted from this PPTX file." }

  const document: StudioDocument = {
    schemaVersion: STUDIO_SCHEMA_VERSION,
    id: createId(),
    name: preferredName?.trim() || file.name.replace(/\.pptx$/i, "") || "Imported presentation",
    pages,
  }

  const checked = validateClientDocument(document)
  if (!checked.ok) {
    return {
      message: "The converted PPTX did not match the Locker Studio schema.",
      details: checked.errors.slice(0, 12),
    }
  }

  const uniqueWarnings = [...new Set(warnings)]
  if (document.pages.every((page) => page.elements.length === 0)) {
    uniqueWarnings.push("No editable objects were found. The slides may use unsupported PowerPoint features.")
  }

  return {
    document: checked.document,
    summary: summarizeDocument(checked.document, "pptx", uniqueWarnings),
  }
}
