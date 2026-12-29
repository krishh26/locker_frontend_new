export const PAGE_WIDTH = 794
export const PAGE_HEIGHT = 1123
export const STUDIO_SCHEMA_VERSION = 1

export type TextAlign = "left" | "center" | "right" | "justify"
export type FontStyle = "normal" | "bold" | "italic" | "bold italic"
export type TextCase = "none" | "uppercase" | "lowercase" | "title"
export type ListStyle = "none" | "bullet" | "numbered" | "dash"
export type ElementAnimation = "none" | "fade" | "rise" | "pop"

export type ElementBase = {
  id: string
  name?: string
  x: number
  y: number
  width: number
  height: number
  rotation: number
  opacity: number
  fill: string
  stroke: string
  strokeWidth: number
  locked?: boolean
  hidden?: boolean
  groupId?: string
  lockRatio?: boolean
  animation?: ElementAnimation
}

export type TextElement = ElementBase & {
  type: "text"
  text: string
  fontSize: number
  fontFamily: string
  fontStyle: FontStyle
  underline: boolean
  align: TextAlign
  lineHeight?: number
  letterSpacing?: number
  background?: string
  padding?: number
  cornerRadius?: number
  verticalAlign?: "top" | "middle" | "bottom"
  wrap?: "word" | "none"
  strikethrough?: boolean
  shadowColor?: string
  shadowBlur?: number
  shadowOffsetX?: number
  shadowOffsetY?: number
  textCase?: TextCase
  listStyle?: ListStyle
}

export type FrameShape = "rect" | "rounded" | "circle" | "ellipse" | "triangle" | "star" | "hexagon"

export type ImageElement = ElementBase & {
  type: "image"
  src: string
  fit?: "fill" | "contain" | "cover"
  flipX?: boolean
  flipY?: boolean
  cornerRadius?: number
  cropX?: number
  cropY?: number
  cropWidth?: number
  cropHeight?: number
  brightness?: number
  contrast?: number
  saturation?: number
  frame?: FrameShape
  isFrame?: boolean
  imageOffsetX?: number
  imageOffsetY?: number
  imageScale?: number
}

export type ShapeElement = ElementBase & {
  type: "shape"
  shape: "rect" | "ellipse" | "line" | "arrow" | "triangle" | "star" | "polygon" | "bubble" | "cloud"
  cornerRadius: number
  sides?: number
  starPoints?: number
  dash?: "solid" | "dashed" | "dotted"
  variant?: number
}

export type StudioElement = TextElement | ImageElement | ShapeElement

export type StudioPage = {
  id: string
  name: string
  width: number
  height: number
  background: string
  backgroundImage?: string
  backgroundFit?: "fill" | "contain" | "cover"
  backgroundPattern?: "dots" | "stripes" | "grid"
  gradientFrom?: string
  gradientTo?: string
  guides?: StudioGuide[]
  elements: StudioElement[]
}

export type StudioGuide = {
  id: string
  axis: "x" | "y"
  position: number
}

export type StudioDocument = {
  schemaVersion: typeof STUDIO_SCHEMA_VERSION
  id: string
  name: string
  pages: StudioPage[]
}

export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID()
  }
  return `id-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

const base = (partial: Partial<ElementBase> = {}): ElementBase => ({
  id: createId(),
  x: 80,
  y: 80,
  width: 240,
  height: 120,
  rotation: 0,
  opacity: 1,
  fill: "#2563eb",
  stroke: "#1e3a8a",
  strokeWidth: 0,
  ...partial,
})

export function createTextElement(partial: Partial<TextElement> = {}): TextElement {
  const fontSize = partial.fontSize ?? 32
  const lineHeight = partial.lineHeight ?? 1
  const padding = partial.padding ?? 0
  return {
    ...base({
      width: 320,
      height: Math.ceil(fontSize * lineHeight + padding * 2),
      fill: "#111827",
      stroke: "#111827",
      strokeWidth: 0,
    }),
    type: "text",
    text: "Add a heading",
    fontSize,
    fontFamily: "Arial",
    fontStyle: "bold",
    underline: false,
    align: "left",
    wrap: "word",
    ...partial,
    id: partial.id ?? createId(),
  }
}

export function createShapeElement(
  shape: ShapeElement["shape"],
  partial: Partial<ShapeElement> = {},
): ShapeElement {
  return {
    ...base(),
    type: "shape",
    shape,
    cornerRadius: shape === "rect" ? 8 : 0,
    ...partial,
    id: partial.id ?? createId(),
  }
}

export function createImageElement(src: string, partial: Partial<ImageElement> = {}): ImageElement {
  return {
    ...base({ width: 280, height: 180, fill: "#ffffff", strokeWidth: 0 }),
    type: "image",
    src,
    ...partial,
    id: partial.id ?? createId(),
  }
}

export function fitImageOnPage(
  naturalWidth: number,
  naturalHeight: number,
  pageWidth: number,
  pageHeight: number,
) {
  const ratio = Math.max(1, naturalWidth) / Math.max(1, naturalHeight)
  const maxWidth = Math.min(420, pageWidth * 0.8)
  const maxHeight = Math.min(420, pageHeight * 0.8)
  let width = maxWidth
  let height = width / ratio
  if (height > maxHeight) {
    height = maxHeight
    width = height * ratio
  }
  width = Math.max(24, Math.round(width))
  height = Math.max(24, Math.round(height))
  return {
    width,
    height,
    x: Math.round((pageWidth - width) / 2),
    y: Math.round((pageHeight - height) / 2),
  }
}

export function createPage(index = 1, partial: Partial<StudioPage> = {}): StudioPage {
  return {
    name: `Page ${index}`,
    width: PAGE_WIDTH,
    height: PAGE_HEIGHT,
    background: "#ffffff",
    elements: [],
    ...partial,
    id: partial.id ?? createId(),
  }
}

export function createDocument(): StudioDocument {
  return {
    schemaVersion: STUDIO_SCHEMA_VERSION,
    id: createId(),
    name: "Untitled newsletter",
    pages: [createPage(1)],
  }
}

export function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function mapPage(
  doc: StudioDocument,
  pageId: string,
  update: (page: StudioPage) => StudioPage,
): StudioDocument {
  return {
    ...doc,
    pages: doc.pages.map((page) => (page.id === pageId ? update(page) : page)),
  }
}

export function addElement(
  doc: StudioDocument,
  pageId: string,
  element: StudioElement,
): StudioDocument {
  return mapPage(doc, pageId, (page) => ({
    ...page,
    elements: [...page.elements, element],
  }))
}

export function updateElement(
  doc: StudioDocument,
  pageId: string,
  elementId: string,
  patch: Partial<StudioElement>,
): StudioDocument {
  return mapPage(doc, pageId, (page) => ({
    ...page,
    elements: page.elements.map((element) =>
      element.id === elementId ? ({ ...element, ...patch } as StudioElement) : element,
    ),
  }))
}

export function removeElements(
  doc: StudioDocument,
  pageId: string,
  ids: string[],
): StudioDocument {
  const drop = new Set(ids)
  return mapPage(doc, pageId, (page) => ({
    ...page,
    elements: page.elements.filter((element) => !drop.has(element.id)),
  }))
}

export function duplicateElements(
  doc: StudioDocument,
  pageId: string,
  ids: string[],
): { doc: StudioDocument; newIds: string[] } {
  const page = doc.pages.find((item) => item.id === pageId)
  if (!page) return { doc, newIds: [] }
  const copies = page.elements
    .filter((element) => ids.includes(element.id))
    .map((element) => ({
      ...clone(element),
      id: createId(),
      x: element.x + 24,
      y: element.y + 24,
    }))
  return {
    doc: mapPage(doc, pageId, (current) => ({
      ...current,
      elements: [...current.elements, ...copies],
    })),
    newIds: copies.map((element) => element.id),
  }
}

export function reorderElement(
  doc: StudioDocument,
  pageId: string,
  elementId: string,
  direction: "forward" | "backward" | "front" | "back",
): StudioDocument {
  return mapPage(doc, pageId, (page) => {
    const index = page.elements.findIndex((element) => element.id === elementId)
    if (index < 0) return page
    const elements = [...page.elements]
    const [item] = elements.splice(index, 1)
    if (direction === "front") elements.push(item)
    else if (direction === "back") elements.unshift(item)
    else if (direction === "forward") elements.splice(Math.min(index + 1, elements.length), 0, item)
    else elements.splice(Math.max(index - 1, 0), 0, item)
    return { ...page, elements }
  })
}

export function nudgeElements(doc: StudioDocument, pageId: string, ids: string[], dx: number, dy: number): StudioDocument {
  const move = new Set(ids)
  return mapPage(doc, pageId, (page) => ({
    ...page,
    elements: page.elements.map((element) =>
      move.has(element.id) && !element.locked ? { ...element, x: element.x + dx, y: element.y + dy } : element,
    ),
  }))
}

export function placeElements(doc: StudioDocument, pageId: string, patches: { id: string; x: number; y: number }[]): StudioDocument {
  const byId = new Map(patches.map((patch) => [patch.id, patch]))
  return mapPage(doc, pageId, (page) => ({
    ...page,
    elements: page.elements.map((element) => {
      const patch = byId.get(element.id)
      return patch && !element.locked ? { ...element, x: patch.x, y: patch.y } : element
    }),
  }))
}

export function reorderLayer(doc: StudioDocument, pageId: string, elementId: string, toIndex: number): StudioDocument {
  return mapPage(doc, pageId, (page) => {
    const from = page.elements.findIndex((element) => element.id === elementId)
    if (from < 0) return page
    const elements = [...page.elements]
    const [item] = elements.splice(from, 1)
    const index = Math.max(0, Math.min(toIndex, elements.length))
    elements.splice(index, 0, item)
    return { ...page, elements }
  })
}

export function groupElements(doc: StudioDocument, pageId: string, ids: string[]): StudioDocument {
  if (ids.length < 2) return doc
  const groupId = createId()
  const chosen = new Set(ids)
  return mapPage(doc, pageId, (page) => ({
    ...page,
    elements: page.elements.map((element) => (chosen.has(element.id) ? { ...element, groupId } : element)),
  }))
}

export function ungroupElements(doc: StudioDocument, pageId: string, ids: string[]): StudioDocument {
  const page = doc.pages.find((item) => item.id === pageId)
  if (!page) return doc
  const groups = new Set(
    page.elements.filter((element) => ids.includes(element.id) && element.groupId).map((element) => element.groupId),
  )
  if (groups.size === 0) return doc
  return mapPage(doc, pageId, (current) => ({
    ...current,
    elements: current.elements.map((element) => {
      if (!element.groupId || !groups.has(element.groupId)) return element
      const copy = { ...element }
      delete copy.groupId
      return copy
    }),
  }))
}

export function alignSelection(
  doc: StudioDocument,
  pageId: string,
  ids: string[],
  edge: "left" | "center" | "right" | "top" | "middle" | "bottom",
): StudioDocument {
  const page = doc.pages.find((item) => item.id === pageId)
  if (!page) return doc
  const chosen = page.elements.filter((element) => ids.includes(element.id) && !element.locked)
  if (chosen.length === 0) return doc
  const bounds = {
    left: Math.min(...chosen.map((element) => element.x)),
    top: Math.min(...chosen.map((element) => element.y)),
    right: Math.max(...chosen.map((element) => element.x + element.width)),
    bottom: Math.max(...chosen.map((element) => element.y + element.height)),
  }
  const target = chosen.length === 1 ? { left: 0, top: 0, right: page.width, bottom: page.height, cx: page.width / 2, cy: page.height / 2 } : {
    left: bounds.left,
    top: bounds.top,
    right: bounds.right,
    bottom: bounds.bottom,
    cx: (bounds.left + bounds.right) / 2,
    cy: (bounds.top + bounds.bottom) / 2,
  }
  return mapPage(doc, pageId, (current) => ({
    ...current,
    elements: current.elements.map((element) => {
      if (!ids.includes(element.id) || element.locked) return element
      if (edge === "left") return { ...element, x: target.left }
      if (edge === "right") return { ...element, x: target.right - element.width }
      if (edge === "center") return { ...element, x: target.cx - element.width / 2 }
      if (edge === "top") return { ...element, y: target.top }
      if (edge === "bottom") return { ...element, y: target.bottom - element.height }
      return { ...element, y: target.cy - element.height / 2 }
    }),
  }))
}

export function distributeElements(doc: StudioDocument, pageId: string, ids: string[], axis: "horizontal" | "vertical"): StudioDocument {
  const page = doc.pages.find((item) => item.id === pageId)
  if (!page) return doc
  const chosen = page.elements.filter((element) => ids.includes(element.id) && !element.locked)
  if (chosen.length < 3) return doc
  const sorted = [...chosen].sort((a, b) => (axis === "horizontal" ? a.x - b.x : a.y - b.y))
  const first = sorted[0]
  const last = sorted[sorted.length - 1]
  const span = axis === "horizontal" ? last.x - first.x : last.y - first.y
  const step = span / (sorted.length - 1)
  const positions = new Map(sorted.map((element, index) => [element.id, axis === "horizontal" ? first.x + step * index : first.y + step * index]))
  return mapPage(doc, pageId, (current) => ({
    ...current,
    elements: current.elements.map((element) => {
      const position = positions.get(element.id)
      if (position === undefined) return element
      return axis === "horizontal" ? { ...element, x: position } : { ...element, y: position }
    }),
  }))
}

export function addPage(doc: StudioDocument): { doc: StudioDocument; pageId: string } {
  const page = createPage(doc.pages.length + 1)
  return { doc: { ...doc, pages: [...doc.pages, page] }, pageId: page.id }
}

export function duplicatePage(
  doc: StudioDocument,
  pageId: string,
): { doc: StudioDocument; pageId: string } {
  const index = doc.pages.findIndex((page) => page.id === pageId)
  if (index < 0) return { doc, pageId }
  const source = doc.pages[index]
  const copy: StudioPage = {
    ...clone(source),
    id: createId(),
    name: `${source.name} copy`,
    elements: source.elements.map((element) => ({ ...clone(element), id: createId() })),
  }
  const pages = [...doc.pages]
  pages.splice(index + 1, 0, copy)
  return { doc: { ...doc, pages }, pageId: copy.id }
}

export function removePage(doc: StudioDocument, pageId: string): StudioDocument {
  if (doc.pages.length <= 1) return doc
  return { ...doc, pages: doc.pages.filter((page) => page.id !== pageId) }
}

export const PAGE_PRESETS = [
  { id: "a4-portrait", label: "A4 portrait", width: 794, height: 1123 },
  { id: "a4-landscape", label: "A4 landscape", width: 1123, height: 794 },
  { id: "a3-portrait", label: "A3 portrait", width: 1123, height: 1587 },
  { id: "a3-landscape", label: "A3 landscape", width: 1587, height: 1123 },
  { id: "letter-portrait", label: "Letter portrait", width: 816, height: 1056 },
  { id: "letter-landscape", label: "Letter landscape", width: 1056, height: 816 },
  { id: "legal-portrait", label: "Legal portrait", width: 816, height: 1344 },
  { id: "legal-landscape", label: "Legal landscape", width: 1344, height: 816 },
] as const

export function movePage(doc: StudioDocument, pageId: string, direction: -1 | 1): StudioDocument {
  const index = doc.pages.findIndex((page) => page.id === pageId)
  const next = index + direction
  if (index < 0 || next < 0 || next >= doc.pages.length) return doc
  const pages = [...doc.pages]
  const [page] = pages.splice(index, 1)
  pages.splice(next, 0, page)
  return { ...doc, pages }
}

export function alignElement(
  element: StudioElement,
  page: StudioPage,
  edge: "left" | "center" | "right" | "top" | "middle" | "bottom",
): Partial<StudioElement> {
  if (edge === "left") return { x: 0 }
  if (edge === "right") return { x: page.width - element.width }
  if (edge === "center") return { x: (page.width - element.width) / 2 }
  if (edge === "top") return { y: 0 }
  if (edge === "bottom") return { y: page.height - element.height }
  return { y: (page.height - element.height) / 2 }
}

export function updatePage(
  doc: StudioDocument,
  pageId: string,
  patch: Partial<Pick<StudioPage, "name" | "background" | "width" | "height" | "backgroundImage" | "backgroundFit" | "backgroundPattern" | "gradientFrom" | "gradientTo" | "guides" | "elements">>
): StudioDocument {
  return mapPage(doc, pageId, (page) => ({ ...page, ...patch }))
}
