import { describe, expect, it } from "vitest"
import { createShapeElement, createTextElement } from "./document"
import { clientToPage, combinedBounds, elementBounds, elementsInMarquee, idsMovedWithDrag, normalizeRect, rectsIntersect } from "./selection"

describe("studio selection", () => {
  it("normalizes reverse-direction marquee drags", () => {
    expect(normalizeRect(80, 90, 20, 10)).toEqual({ x: 20, y: 10, w: 60, h: 80 })
  })

  it("maps workspace pointers through the page origin, including off-page starts", () => {
    const stageBox = { left: 400, top: 120 }
    expect(clientToPage(400, 120, stageBox, 0.55)).toEqual({ x: 0, y: 0 })
    expect(clientToPage(290, 80, stageBox, 0.55)).toEqual({ x: (290 - 400) / 0.55, y: (80 - 120) / 0.55 })
    const text = createTextElement({ x: 40, y: 40, width: 80, height: 24 })
    const fromWorkspace = normalizeRect(-80, -20, 90, 70)
    expect(elementsInMarquee([text], fromWorkspace).map((item) => item.id)).toEqual([text.id])
  })

  it("selects intersecting unlocked visible elements, including rotated bounds", () => {
    const text = createTextElement({ x: 40, y: 40, width: 120, height: 40 })
    const locked = createShapeElement("rect", { x: 50, y: 50, width: 40, height: 40, locked: true })
    const hidden = createShapeElement("rect", { x: 50, y: 50, width: 40, height: 40, hidden: true })
    const rotated = createShapeElement("rect", { x: 200, y: 40, width: 80, height: 20, rotation: 90 })
    const hits = elementsInMarquee([text, locked, hidden, rotated], { x: 30, y: 30, w: 200, h: 80 })
    expect(hits.map((item) => item.id)).toEqual([text.id, rotated.id])
    expect(rectsIntersect({ x: 0, y: 0, w: 10, h: 10 }, { x: 10, y: 10, w: 10, h: 10 })).toBe(false)
    expect(elementBounds(rotated).h).toBeGreaterThan(70)
    expect(combinedBounds([text, rotated])?.w).toBeGreaterThan(text.width)
  })

  it("moves the dragged object with the current selection and skips locked or hidden peers", () => {
    const a = createTextElement({ x: 0, y: 0, width: 40, height: 20 })
    const b = createShapeElement("rect", { x: 80, y: 0, width: 40, height: 40 })
    const locked = createShapeElement("rect", { x: 160, y: 0, width: 40, height: 40, locked: true })
    const hidden = createShapeElement("rect", { x: 200, y: 0, width: 40, height: 40, hidden: true })
    expect(idsMovedWithDrag([a, b, locked, hidden], a.id, [a.id, b.id, locked.id, hidden.id])).toEqual([a.id, b.id])
    expect(idsMovedWithDrag([a, b], b.id, [a.id])).toEqual([a.id, b.id])
  })
})
