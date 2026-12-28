import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { importNativeStudioDocument } from "./native"
import { sanitizeSvgMarkup } from "./svg"
import { isImportError } from "./index"
import { STUDIO_SCHEMA_VERSION, createId } from "../document"

const sample = {
  schemaVersion: STUDIO_SCHEMA_VERSION,
  id: "doc-1",
  name: "Sample",
  pages: [
    {
      id: "page-1",
      name: "Page 1",
      width: 794,
      height: 1123,
      background: "#ffffff",
      elements: [
        {
          id: "t1",
          type: "text",
          text: "Hello",
          x: 10,
          y: 10,
          width: 100,
          height: 40,
          rotation: 0,
          opacity: 1,
          fill: "#111827",
          stroke: "#111827",
          strokeWidth: 0,
          fontSize: 24,
          fontFamily: "Arial",
          fontStyle: "bold",
          underline: false,
          align: "left",
        },
        {
          id: "s1",
          type: "shape",
          shape: "rect",
          x: 20,
          y: 80,
          width: 120,
          height: 60,
          rotation: 0,
          opacity: 1,
          fill: "#2563eb",
          stroke: "#1e3a8a",
          strokeWidth: 0,
          cornerRadius: 8,
        },
      ],
    },
  ],
}

describe("studio import", () => {
  it("imports a native document and regenerates ids", () => {
    const native = importNativeStudioDocument(sample, "Imported")
    expect(isImportError(native)).toBe(false)
    if (!isImportError(native)) {
      expect(native.document.name).toBe("Imported")
      expect(native.document.id).not.toBe(sample.id)
      expect(native.summary.textCount).toBe(1)
      expect(native.summary.shapeCount).toBe(1)
    }
  })

  it("rejects Fabric payloads", () => {
    const fabric = importNativeStudioDocument({ version: "5.3.0", objects: [{ type: "rect" }] })
    expect(isImportError(fabric)).toBe(true)
    if (isImportError(fabric)) {
      expect(fabric.message).toMatch(/Fabric/i)
    }
  })

  it("imports a relaxed Claude-style draft", () => {
    const claudeRelaxed = importNativeStudioDocument({
      name: "Relaxed Claude draft",
      pages: [
        {
          width: 794,
          height: 1123,
          background: "#fff",
          elements: [
            { type: "text", text: "Hello", x: 10, y: 10, width: 200, height: 40, fontSize: 24 },
            { type: "shape", shape: "circle", x: 40, y: 80, width: 80, height: 80, fill: "#f59e0b" },
            { type: "image", src: "placeholder", x: 140, y: 80, width: 120, height: 90 },
          ],
        },
      ],
    })
    expect(isImportError(claudeRelaxed)).toBe(false)
    if (!isImportError(claudeRelaxed)) {
      expect(claudeRelaxed.summary.textCount).toBe(1)
      expect(claudeRelaxed.summary.shapeCount).toBe(1)
      expect(claudeRelaxed.summary.imageCount).toBe(1)
      const shape = claudeRelaxed.document.pages[0].elements.find((el) => el.type === "shape")
      expect(shape && shape.type === "shape" ? shape.shape : null).toBe("ellipse")
    }
  })

  it("imports the newsletter fixture with grouped elements", () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const newsletter = JSON.parse(
      readFileSync(join(here, "fixtures", "claude-newsletter-template.json"), "utf8"),
    ) as unknown
    const importedNewsletter = importNativeStudioDocument(newsletter)
    expect(isImportError(importedNewsletter)).toBe(false)
    if (!isImportError(importedNewsletter)) {
      expect(importedNewsletter.summary.pageCount).toBeGreaterThanOrEqual(2)
      expect(importedNewsletter.summary.textCount).toBeGreaterThanOrEqual(2)
      expect(importedNewsletter.summary.imageCount).toBeGreaterThanOrEqual(2)
      expect(importedNewsletter.summary.shapeCount).toBeGreaterThanOrEqual(3)
      const groups = importedNewsletter.document.pages[0].elements.filter((el) => el.groupId)
      expect(groups.length).toBeGreaterThanOrEqual(2)
      expect(new Set(groups.map((el) => el.groupId)).size).toBe(1)
    }
  })

  it("sanitizes SVG markup", () => {
    expect(
      sanitizeSvgMarkup('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>')?.includes("<svg"),
    ).toBe(true)
    expect(sanitizeSvgMarkup("<svg><script>alert(1)</script></svg>")).toBeNull()
    expect(createId()).toBeTruthy()
  })
})
