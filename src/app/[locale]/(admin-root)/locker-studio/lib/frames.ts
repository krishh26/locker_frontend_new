import { createId, createImageElement, type FrameShape, type ImageElement, type StudioElement } from "./document"

export const FRAME_DRAG_TYPE = "application/x-locker-image"

export type FramePreset = {
  id: string
  label: string
  width: number
  height: number
  frame: FrameShape
  lockRatio?: boolean
}

export type GridPreset = {
  id: string
  label: string
  cells: { x: number; y: number; w: number; h: number; frame?: FrameShape }[]
}

export const FRAME_PRESETS: FramePreset[] = [
  { id: "rect", label: "Rectangle", width: 240, height: 180, frame: "rect" },
  { id: "rounded", label: "Rounded", width: 240, height: 180, frame: "rounded" },
  { id: "square", label: "Square", width: 180, height: 180, frame: "rect", lockRatio: true },
  { id: "circle", label: "Circle", width: 180, height: 180, frame: "circle", lockRatio: true },
  { id: "ellipse", label: "Ellipse", width: 240, height: 160, frame: "ellipse" },
  { id: "portrait", label: "Portrait", width: 160, height: 220, frame: "rect" },
  { id: "landscape", label: "Landscape", width: 260, height: 160, frame: "rect" },
  { id: "triangle", label: "Triangle", width: 200, height: 180, frame: "triangle" },
  { id: "star", label: "Star", width: 190, height: 190, frame: "star", lockRatio: true },
  { id: "hexagon", label: "Hexagon", width: 200, height: 180, frame: "hexagon" },
]

export const GRID_PRESETS: GridPreset[] = [
  {
    id: "grid-2h",
    label: "Two side by side",
    cells: [
      { x: 64, y: 80, w: 300, h: 220 },
      { x: 396, y: 80, w: 300, h: 220 },
    ],
  },
  {
    id: "grid-2v",
    label: "Two stacked",
    cells: [
      { x: 120, y: 64, w: 520, h: 220 },
      { x: 120, y: 312, w: 520, h: 220 },
    ],
  },
  {
    id: "grid-4",
    label: "Four photo grid",
    cells: [
      { x: 64, y: 64, w: 300, h: 220 },
      { x: 396, y: 64, w: 300, h: 220 },
      { x: 64, y: 312, w: 300, h: 220 },
      { x: 396, y: 312, w: 300, h: 220 },
    ],
  },
]

export function isPhotoFrame(element: StudioElement): element is ImageElement {
  return element.type === "image" && Boolean(element.isFrame)
}

export function createFrameElement(preset: Pick<FramePreset, "label" | "width" | "height" | "frame" | "lockRatio">, partial: Partial<ImageElement> = {}): ImageElement {
  return createImageElement("", {
    name: partial.name ?? preset.label,
    width: preset.width,
    height: preset.height,
    frame: preset.frame,
    isFrame: true,
    fit: "cover",
    fill: "#e2e8f0",
    stroke: "#94a3b8",
    strokeWidth: 2,
    cornerRadius: preset.frame === "rounded" ? 24 : 0,
    lockRatio: preset.lockRatio,
    imageOffsetX: 0,
    imageOffsetY: 0,
    imageScale: 1,
    ...partial,
    src: partial.src ?? "",
    id: partial.id ?? createId(),
  })
}

export function createGridFrames(preset: GridPreset): ImageElement[] {
  const groupId = createId()
  return preset.cells.map((cell, index) =>
    createFrameElement(
      { label: `${preset.label} ${index + 1}`, width: cell.w, height: cell.h, frame: cell.frame ?? "rect" },
      { x: cell.x, y: cell.y, groupId },
    ),
  )
}

export function placeImageInFrame(frame: ImageElement, src: string): Partial<ImageElement> {
  return {
    src,
    fit: "cover",
    cropX: 0,
    cropY: 0,
    cropWidth: 1,
    cropHeight: 1,
    imageOffsetX: 0,
    imageOffsetY: 0,
    imageScale: 1,
  }
}

export function clearFrameImage(): Partial<ImageElement> {
  return {
    src: "",
    cropX: 0,
    cropY: 0,
    cropWidth: 1,
    cropHeight: 1,
    imageOffsetX: 0,
    imageOffsetY: 0,
    imageScale: 1,
  }
}

export function localPoint(element: { x: number; y: number; width: number; height: number; rotation: number }, px: number, py: number) {
  const cx = element.x + element.width / 2
  const cy = element.y + element.height / 2
  const rad = (-element.rotation * Math.PI) / 180
  const dx = px - cx
  const dy = py - cy
  return {
    x: dx * Math.cos(rad) - dy * Math.sin(rad) + element.width / 2,
    y: dx * Math.sin(rad) + dy * Math.cos(rad) + element.height / 2,
  }
}

function pointInPolygon(x: number, y: number, points: { x: number; y: number }[]) {
  let inside = false
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const intersect = points[i].y > y !== points[j].y > y && x < ((points[j].x - points[i].x) * (y - points[i].y)) / (points[j].y - points[i].y) + points[i].x
    if (intersect) inside = !inside
  }
  return inside
}

export function framePolygon(shape: FrameShape, width: number, height: number) {
  if (shape === "triangle") return [{ x: width / 2, y: 0 }, { x: width, y: height }, { x: 0, y: height }]
  if (shape === "hexagon") {
    return Array.from({ length: 6 }, (_, index) => {
      const angle = (Math.PI / 3) * index - Math.PI / 6
      return { x: width / 2 + Math.cos(angle) * (width / 2), y: height / 2 + Math.sin(angle) * (height / 2) }
    })
  }
  if (shape === "star") {
    const outer = Math.min(width, height) / 2
    const inner = outer / 2.2
    return Array.from({ length: 10 }, (_, index) => {
      const radius = index % 2 === 0 ? outer : inner
      const angle = -Math.PI / 2 + (index * Math.PI) / 5
      return { x: width / 2 + Math.cos(angle) * radius, y: height / 2 + Math.sin(angle) * radius }
    })
  }
  return [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ]
}

export function pointInFrame(element: ImageElement, px: number, py: number) {
  const local = localPoint(element, px, py)
  if (local.x < 0 || local.y < 0 || local.x > element.width || local.y > element.height) return false
  const shape = element.frame ?? "rect"
  if (shape === "circle" || shape === "ellipse") {
    const nx = (local.x - element.width / 2) / (element.width / 2)
    const ny = (local.y - element.height / 2) / (element.height / 2)
    return nx * nx + ny * ny <= 1
  }
  if (shape === "triangle" || shape === "star" || shape === "hexagon") {
    return pointInPolygon(local.x, local.y, framePolygon(shape, element.width, element.height))
  }
  return true
}

export function findFrameAt(elements: StudioElement[], px: number, py: number) {
  for (let index = elements.length - 1; index >= 0; index -= 1) {
    const element = elements[index]
    if (!isPhotoFrame(element) || element.hidden || element.locked) continue
    if (pointInFrame(element, px, py)) return element
  }
  return null
}

type ClipContext = {
  beginPath: () => void
  moveTo: (x: number, y: number) => void
  lineTo: (x: number, y: number) => void
  closePath: () => void
  rect: (x: number, y: number, w: number, h: number) => void
  arc: (x: number, y: number, r: number, start: number, end: number) => void
  ellipse?: (x: number, y: number, rx: number, ry: number, rotation: number, start: number, end: number) => void
  quadraticCurveTo?: (cpx: number, cpy: number, x: number, y: number) => void
}

export function clipFramePath(context: ClipContext, shape: FrameShape, width: number, height: number, radius = 0) {
  context.beginPath()
  if (shape === "circle" || shape === "ellipse") {
    if (context.ellipse) context.ellipse(width / 2, height / 2, width / 2, height / 2, 0, 0, Math.PI * 2)
    else context.arc(width / 2, height / 2, Math.min(width, height) / 2, 0, Math.PI * 2)
    return
  }
  if (shape === "rounded" || radius > 0) {
    const r = Math.min(Math.max(radius, shape === "rounded" ? 16 : 0), width / 2, height / 2)
    if (context.quadraticCurveTo) {
      context.moveTo(r, 0)
      context.lineTo(width - r, 0)
      context.quadraticCurveTo(width, 0, width, r)
      context.lineTo(width, height - r)
      context.quadraticCurveTo(width, height, width - r, height)
      context.lineTo(r, height)
      context.quadraticCurveTo(0, height, 0, height - r)
      context.lineTo(0, r)
      context.quadraticCurveTo(0, 0, r, 0)
      context.closePath()
      return
    }
  }
  if (shape === "triangle" || shape === "star" || shape === "hexagon") {
    const points = framePolygon(shape, width, height)
    context.moveTo(points[0].x, points[0].y)
    points.slice(1).forEach((point) => context.lineTo(point.x, point.y))
    context.closePath()
    return
  }
  context.rect(0, 0, width, height)
}

export function frameClipCss(shape: FrameShape | undefined) {
  if (shape === "circle" || shape === "ellipse") return "clip-path:ellipse(50% 50% at 50% 50%);"
  if (shape === "triangle") return "clip-path:polygon(50% 0,100% 100%,0 100%);"
  if (shape === "hexagon") return "clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);"
  if (shape === "star") return "clip-path:polygon(50% 0%,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%);"
  return ""
}
