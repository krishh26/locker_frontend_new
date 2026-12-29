import type { TextElement } from "./document"
import { formatTextContent } from "./text-format"

const MIN_SIZE = 12

const LAYOUT_KEYS = [
  "text",
  "fontSize",
  "fontFamily",
  "fontStyle",
  "underline",
  "strikethrough",
  "align",
  "lineHeight",
  "letterSpacing",
  "padding",
  "wrap",
  "listStyle",
  "textCase",
] as const

export function textLayoutChanged(patch: Partial<TextElement>) {
  return LAYOUT_KEYS.some((key) => key in patch)
}

export function konvaTextConfig(element: TextElement) {
  const decoration = [element.underline ? "underline" : "", element.strikethrough ? "line-through" : ""]
    .filter(Boolean)
    .join(" ")
  return {
    text: formatTextContent(element),
    fontSize: element.fontSize,
    fontFamily: element.fontFamily,
    fontStyle: element.fontStyle === "normal" ? "normal" : element.fontStyle,
    textDecoration: decoration,
    align: element.align === "justify" ? "justify" : element.align,
    verticalAlign: "top" as const,
    wrap: element.wrap === "none" ? "none" : "word",
    ellipsis: false,
    padding: element.padding ?? 0,
    lineHeight: element.lineHeight ?? 1,
    letterSpacing: element.letterSpacing ?? 0,
  }
}

function contextFont(element: TextElement) {
  const italic = element.fontStyle.includes("italic") ? "italic " : ""
  const bold = element.fontStyle.includes("bold") ? "bold " : ""
  return `${italic}${bold}${element.fontSize}px ${element.fontFamily}`
}

function measureLineWidth(element: TextElement, text: string) {
  const letterSpacing = element.letterSpacing ?? 0
  const extra = letterSpacing * text.length
  if (typeof document === "undefined") {
    return text.length * element.fontSize * 0.5 + extra
  }
  const canvas = document.createElement("canvas")
  const context = canvas.getContext("2d")
  if (!context) return text.length * element.fontSize * 0.5 + extra
  context.font = contextFont(element)
  return context.measureText(text).width + extra
}

function nextWordEnd(text: string) {
  const space = text.search(/[\s-]/)
  if (space < 0) return text.length
  if (text[space] === "-") return space + 1
  return space
}

function wrapLine(element: TextElement, line: string, maxWidth: number) {
  const width = measureLineWidth(element, line)
  if (width <= maxWidth || maxWidth <= 0) return [line]
  const rows: string[] = []
  let remaining = line.trimStart()
  while (remaining.length > 0) {
    if (measureLineWidth(element, remaining) <= maxWidth) {
      rows.push(remaining)
      break
    }
    let low = 0
    let high = remaining.length
    let fit = ""
    while (low < high) {
      const mid = (low + high) >>> 1
      const substr = remaining.slice(0, mid + 1)
      if (measureLineWidth(element, substr) <= maxWidth) {
        low = mid + 1
        fit = substr
      } else {
        high = mid
      }
    }
    const wordEnd = nextWordEnd(remaining)
    const word = remaining.slice(0, wordEnd)
    if (!fit) {
      rows.push(word.trimEnd())
      remaining = remaining.slice(wordEnd).trimStart()
      continue
    }
    const nextChar = remaining[fit.length]
    const atBreak = nextChar === " " || nextChar === "-"
    let wrapIndex = atBreak ? fit.length : Math.max(fit.lastIndexOf(" "), fit.lastIndexOf("-")) + 1
    if (wrapIndex <= 0) {
      rows.push(word.trimEnd())
      remaining = remaining.slice(wordEnd).trimStart()
      continue
    }
    rows.push(remaining.slice(0, wrapIndex).trimEnd())
    remaining = remaining.slice(wrapIndex).trimStart()
  }
  return rows.length > 0 ? rows : [line]
}

export function minTextBoxWidth(element: TextElement) {
  if (element.wrap === "none") return MIN_SIZE
  const padding = (element.padding ?? 0) * 2
  const content = formatTextContent(element)
  const tokens = content.split(/[\s]+/).flatMap((part) => {
    const pieces: string[] = []
    let buffer = ""
    for (const char of part) {
      buffer += char
      if (char === "-") {
        pieces.push(buffer)
        buffer = ""
      }
    }
    if (buffer) pieces.push(buffer)
    return pieces
  }).filter(Boolean)
  if (tokens.length === 0) return MIN_SIZE
  const longest = Math.max(...tokens.map((token) => measureLineWidth(element, token)))
  return Math.max(MIN_SIZE, Math.ceil(longest + padding))
}

export function measureTextFrame(element: TextElement): { width: number; height: number } {
  const padding = element.padding ?? 0
  const lineHeightPx = (element.lineHeight ?? 1) * element.fontSize
  const content = formatTextContent(element)
  const paragraphs = content.split("\n")
  if (element.wrap === "none") {
    const lines = paragraphs.length > 0 ? paragraphs : [""]
    const width = Math.max(MIN_SIZE, Math.ceil(Math.max(...lines.map((line) => measureLineWidth(element, line))) + padding * 2))
    const height = Math.max(MIN_SIZE, Math.ceil(lines.length * lineHeightPx + padding * 2))
    return { width, height }
  }
  const boxWidth = Math.max(minTextBoxWidth(element), element.width)
  const maxWidth = Math.max(1, boxWidth - padding * 2)
  const lines = paragraphs.flatMap((line) => wrapLine(element, line, maxWidth))
  const count = Math.max(1, lines.length)
  return {
    width: Math.max(MIN_SIZE, boxWidth),
    height: Math.max(MIN_SIZE, Math.ceil(count * lineHeightPx + padding * 2)),
  }
}

export function fittedTextElement(element: TextElement): TextElement {
  return { ...element, ...measureTextFrame(element) }
}

export function fittedTextPatch(element: TextElement, patch: Partial<TextElement>): Partial<TextElement> {
  const sizeTouched = "width" in patch || "height" in patch
  if (!textLayoutChanged(patch) && !sizeTouched) return patch
  const next = { ...element, ...patch }
  const frame = measureTextFrame(next)
  const width = next.wrap === "none" ? Math.max(frame.width, next.width) : Math.max(next.width, minTextBoxWidth(next))
  const height = Math.max(next.height, frame.height)
  if (width === next.width && height === next.height) return patch
  return { ...patch, width, height }
}

export function textBoxSize(element: TextElement) {
  const frame = measureTextFrame(element)
  return {
    width: element.wrap === "none" ? Math.max(element.width, frame.width) : Math.max(minTextBoxWidth(element), element.width),
    height: Math.max(element.height, frame.height),
  }
}

const SIDE_ANCHORS = new Set(["middle-left", "middle-right"])

export function textResizeBox(element: TextElement, scaledWidth: number, scaledHeight: number, anchor: string) {
  const width = Math.max(minTextBoxWidth(element), Math.max(MIN_SIZE, scaledWidth))
  const wrapHeight = measureTextFrame({ ...element, width }).height
  const height = SIDE_ANCHORS.has(anchor)
    ? wrapHeight
    : Math.max(MIN_SIZE, scaledHeight, wrapHeight)
  return { width, height }
}
