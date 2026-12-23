import { describe, expect, it } from "vitest"
import {
  addElement,
  createDocument,
  createShapeElement,
  createImageElement,
  createTextElement,
  fitImageOnPage,
  duplicateElements,
  duplicatePage,
  removeElements,
  removePage,
  reorderElement,
  updateElement,
} from "./document"
import { commit, createHistory, redo, undo } from "./history"
import { createFrameElement, findFrameAt, placeImageInFrame } from "./frames"

describe("studio document", () => {
  it("keeps stable ids when adding and duplicating objects", () => {
    const doc = createDocument()
    const pageId = doc.pages[0].id
    const text = createTextElement()
    const withText = addElement(doc, pageId, text)
    expect(withText.pages[0].elements[0].id).toBe(text.id)

    const { doc: copied, newIds } = duplicateElements(withText, pageId, [text.id])
    expect(newIds).toHaveLength(1)
    expect(newIds[0]).not.toBe(text.id)
    expect(copied.pages[0].elements).toHaveLength(2)
    expect(copied.pages[0].elements[1].x).toBe(text.x + 24)
  })

  it("reorders layers and refuses to delete the last page", () => {
    const doc = createDocument()
    const pageId = doc.pages[0].id
    const a = createShapeElement("rect")
    const b = createShapeElement("ellipse")
    let next = addElement(addElement(doc, pageId, a), pageId, b)
    next = reorderElement(next, pageId, b.id, "back")
    expect(next.pages[0].elements.map((item) => item.id)).toEqual([b.id, a.id])

    const { doc: twoPages } = duplicatePage(next, pageId)
    expect(twoPages.pages).toHaveLength(2)
    expect(twoPages.pages[1].elements[0].id).not.toBe(twoPages.pages[0].elements[0].id)

    const removed = removePage(removePage(twoPages, twoPages.pages[1].id), twoPages.pages[0].id)
    expect(removed.pages).toHaveLength(1)

    const cleared = removeElements(next, pageId, [a.id])
    expect(cleared.pages[0].elements.map((item) => item.id)).toEqual([b.id])
  })

  it("centres a library image and keeps its aspect ratio", () => {
    const placed = fitImageOnPage(1600, 800, 794, 1123)
    expect(placed.width / placed.height).toBeCloseTo(2, 1)
    expect(placed.x).toBe(Math.round((794 - placed.width) / 2))
    expect(placed.y).toBe(Math.round((1123 - placed.height) / 2))
    const image = createImageElement("https://cdn.example.com/photo.png", { ...placed, lockRatio: true })
    expect(image.src).toBe("https://cdn.example.com/photo.png")
    expect(image.lockRatio).toBe(true)
  })

  it("places an image in a frame without changing the frame geometry", () => {
    const frame = createFrameElement({ label: "Circle", width: 180, height: 180, frame: "circle", lockRatio: true }, { x: 40, y: 60 })
    expect(frame.isFrame).toBe(true)
    expect(frame.src).toBe("")
    const filled = { ...frame, ...placeImageInFrame(frame, "https://cdn.example.com/photo.png") }
    expect(filled.src).toBe("https://cdn.example.com/photo.png")
    expect(filled.x).toBe(40)
    expect(filled.y).toBe(60)
    expect(filled.width).toBe(180)
    expect(filled.height).toBe(180)
    expect(filled.frame).toBe("circle")
    expect(findFrameAt([filled], 130, 150)?.id).toBe(frame.id)
    const doc = createDocument()
    const pageId = doc.pages[0].id
    let history = createHistory(addElement(doc, pageId, frame))
    history = commit(history, updateElement(history.present, pageId, frame.id, placeImageInFrame(frame, "https://cdn.example.com/photo.png")))
    expect((history.present.pages[0].elements[0] as typeof filled).src).toBe("https://cdn.example.com/photo.png")
    history = undo(history)
    expect((history.present.pages[0].elements[0] as typeof frame).src).toBe("")
  })

  it("undo and redo restore completed operations", () => {
    const initial = createDocument()
    let history = createHistory(initial)
    const pageId = initial.pages[0].id
    history = commit(history, addElement(history.present, pageId, createTextElement()))
    expect(history.present.pages[0].elements).toHaveLength(1)
    history = undo(history)
    expect(history.present.pages[0].elements).toHaveLength(0)
    history = redo(history)
    expect(history.present.pages[0].elements).toHaveLength(1)
    history = commit(history, removeElements(history.present, pageId, [history.present.pages[0].elements[0].id]))
    expect(history.future).toHaveLength(0)
  })
})
