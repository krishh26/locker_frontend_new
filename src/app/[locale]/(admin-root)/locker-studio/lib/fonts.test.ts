import { describe, expect, it } from "vitest"
import {
  FONTSOURCE_FONTS,
  LOCAL_FONTS,
  findLocalFont,
  googleFontsCssUrl,
  isSafeFontFamily,
  normalizeFontFamily,
  searchLocalFonts,
} from "./fonts"

describe("studio fonts", () => {
  it("ships a local catalogue covering the requested categories", () => {
    expect(FONTSOURCE_FONTS.length).toBeGreaterThanOrEqual(30)
    expect(FONTSOURCE_FONTS.length).toBeLessThanOrEqual(50)
    expect(LOCAL_FONTS.some((font) => font.family === "Inter" && font.source === "fontsource")).toBe(true)
    expect(LOCAL_FONTS.some((font) => font.category === "indic" && font.family === "Noto Sans Gujarati")).toBe(true)
    expect(LOCAL_FONTS.some((font) => font.category === "indic" && font.family === "Noto Sans Devanagari")).toBe(true)
    expect(findLocalFont("Arial")?.source).toBe("system")
  })

  it("searches local fonts by family, category, and subset", () => {
    expect(searchLocalFonts("playfair").some((font) => font.family === "Playfair Display")).toBe(true)
    expect(searchLocalFonts("", "monospace").every((font) => font.category === "monospace")).toBe(true)
    expect(searchLocalFonts("gujarati").some((font) => font.family === "Noto Sans Gujarati")).toBe(true)
    expect(searchLocalFonts("zzzz")).toHaveLength(0)
  })

  it("rejects unsafe font family values", () => {
    expect(isSafeFontFamily("Noto Sans Gujarati")).toBe(true)
    expect(isSafeFontFamily("Inter")).toBe(true)
    expect(isSafeFontFamily("url(javascript:alert(1))")).toBe(false)
    expect(isSafeFontFamily("Comic Sans; } body {")).toBe(false)
    expect(normalizeFontFamily("<script>", "Arial")).toBe("Arial")
  })

  it("builds an approved Google Fonts CSS URL", () => {
    expect(googleFontsCssUrl("Noto Sans Gujarati", [400, 700], false)).toContain("fonts.googleapis.com/css2?family=Noto+Sans+Gujarati")
    expect(googleFontsCssUrl("Bad;Font")).toBeNull()
  })
})
