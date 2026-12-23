import { describe, expect, it } from "vitest"
import { createShapeElement, createTextElement } from "./document"
import { combinedBounds, elementBounds, elementsInMarquee, normalizeRect, rectsIntersect } from "./selection"

describe("studio selection", () => {
  it("normalizes reverse-direction marquee drags", () => {
    expect(normalizeRect(80, 90, 20, 10)).toEqual({ x: 20, y: 10, w: 60, h: 80 })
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
})
