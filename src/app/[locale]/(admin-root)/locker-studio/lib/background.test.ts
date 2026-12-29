import { describe, expect, it } from "vitest"
import { createDocument, createShapeElement, createTextElement, addElement, updatePage } from "./document"
import { commit, createHistory, redo, undo } from "./history"
import {
  DEFAULT_PAGE_BACKGROUND,
  extractDesignColors,
  normalizePageBackground,
  parseBackgroundHex,
  parseRgbChannel,
  rgbToBackgroundHex,
  searchBackgroundColors,
  withDefaultPageBackgrounds,
} from "./background"

describe("page background", () => {
  it("defaults new pages to white", () => {
    expect(createDocument().pages[0].background).toBe(DEFAULT_PAGE_BACKGROUND)
  })

  it("accepts preset and custom hex colours and rejects invalid input", () => {
    expect(parseBackgroundHex("#dbeafe")).toBe("#dbeafe")
    expect(parseBackgroundHex("1e3a8a")).toBe("#1e3a8a")
    expect(parseBackgroundHex("#abc")).toBe("#aabbcc")
    expect(parseBackgroundHex("not-a-colour")).toBeNull()
    expect(parseBackgroundHex("#gg0000")).toBeNull()
    expect(normalizePageBackground(undefined)).toBe("#ffffff")
    const missing = withDefaultPageBackgrounds({
      ...createDocument(),
      pages: [{ ...createDocument().pages[0], background: undefined as unknown as string }],
    })
    expect(missing.pages[0].background).toBe("#ffffff")
  })

  it("searches colours by name or hex", () => {
    expect(searchBackgroundColors("navy").some((item) => item.hex === "#1e3a8a")).toBe(true)
    expect(searchBackgroundColors("#dbeafe").some((item) => item.name === "Sky")).toBe(true)
    expect(searchBackgroundColors("zzzz")).toHaveLength(0)
  })

  it("extracts distinct colours already used in the design", () => {
    const doc = createDocument()
    const pageId = doc.pages[0].id
    const withObjects = addElement(
      addElement(doc, pageId, createTextElement({ fill: "#004aad" })),
      pageId,
      createShapeElement("rect", { fill: "#fef3c7", stroke: "#d97706" }),
    )
    const colors = extractDesignColors(withObjects)
    expect(colors).toContain("#ffffff")
    expect(colors).toContain("#004aad")
    expect(colors).toContain("#fef3c7")
  })

  it("validates RGB channels before converting", () => {
    expect(parseRgbChannel("37")).toBe(37)
    expect(parseRgbChannel("300")).toBeNull()
    expect(parseRgbChannel("nope")).toBeNull()
    expect(rgbToBackgroundHex(0, 74, 173)).toBe("#004aad")
  })

  it("undoes and redoes a background colour change", () => {
    const doc = createDocument()
    const pageId = doc.pages[0].id
    let history = createHistory(doc)
    history = commit(history, updatePage(history.present, pageId, { background: "#dbeafe" }))
    expect(history.present.pages[0].background).toBe("#dbeafe")
    history = undo(history)
    expect(history.present.pages[0].background).toBe("#ffffff")
    history = redo(history)
    expect(history.present.pages[0].background).toBe("#dbeafe")
  })
})
