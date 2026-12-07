import { describe, expect, it } from "vitest"
import {
  addElement,
  createDocument,
  createShapeElement,
  createTextElement,
  duplicateElements,
  duplicatePage,
  removeElements,
  removePage,
  reorderElement,
} from "./document"
import { commit, createHistory, redo, undo } from "./history"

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
