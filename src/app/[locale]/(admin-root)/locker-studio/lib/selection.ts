import type { StudioElement } from "./document"

export type PageRect = { x: number; y: number; w: number; h: number }

export function normalizeRect(x1: number, y1: number, x2: number, y2: number): PageRect {
  return {
    x: Math.min(x1, x2),
    y: Math.min(y1, y2),
    w: Math.abs(x2 - x1),
    h: Math.abs(y2 - y1),
  }
}

export function clientToPage(
  clientX: number,
  clientY: number,
  stageBox: { left: number; top: number },
  zoom: number,
) {
  const scale = zoom || 1
  return {
    x: (clientX - stageBox.left) / scale,
    y: (clientY - stageBox.top) / scale,
  }
}

export function rectsIntersect(a: PageRect, b: PageRect) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

function rotatesAroundCenter(element: StudioElement) {
  return element.type === "shape" && ["ellipse", "triangle", "polygon", "star", "line", "arrow"].includes(element.shape)
}

export function elementBounds(element: StudioElement): PageRect {
  const rotation = ((element.rotation % 360) + 360) % 360
  if (rotation === 0) return { x: element.x, y: element.y, w: element.width, h: element.height }
  const rad = (rotation * Math.PI) / 180
  const cos = Math.cos(rad)
  const sin = Math.sin(rad)
  const origin = rotatesAroundCenter(element)
    ? { x: element.x + element.width / 2, y: element.y + element.height / 2 }
    : { x: element.x, y: element.y }
  const corners = rotatesAroundCenter(element)
    ? [
        { x: -element.width / 2, y: -element.height / 2 },
        { x: element.width / 2, y: -element.height / 2 },
        { x: element.width / 2, y: element.height / 2 },
        { x: -element.width / 2, y: element.height / 2 },
      ]
    : [
        { x: 0, y: 0 },
        { x: element.width, y: 0 },
        { x: element.width, y: element.height },
        { x: 0, y: element.height },
      ]
  const points = corners.map((corner) => ({
    x: origin.x + corner.x * cos - corner.y * sin,
    y: origin.y + corner.x * sin + corner.y * cos,
  }))
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
}

export function elementsInMarquee(elements: StudioElement[], marquee: PageRect) {
  return elements.filter((element) => {
    if (element.hidden || element.locked) return false
    return rectsIntersect(marquee, elementBounds(element))
  })
}

export function idsMovedWithDrag(elements: StudioElement[], draggedId: string, selectedIds: string[]) {
  const dragged = elements.find((item) => item.id === draggedId)
  if (!dragged || dragged.locked || dragged.hidden) return []
  return elements
    .filter((item) => {
      if (item.locked || item.hidden) return false
      if (item.id === draggedId) return true
      if (selectedIds.includes(item.id)) return true
      if (dragged.groupId && item.groupId === dragged.groupId) return true
      return false
    })
    .map((item) => item.id)
}

export function combinedBounds(elements: StudioElement[]): PageRect | null {
  if (elements.length === 0) return null
  const boxes = elements.map(elementBounds)
  const x = Math.min(...boxes.map((box) => box.x))
  const y = Math.min(...boxes.map((box) => box.y))
  const right = Math.max(...boxes.map((box) => box.x + box.w))
  const bottom = Math.max(...boxes.map((box) => box.y + box.h))
  return { x, y, w: right - x, h: bottom - y }
}
