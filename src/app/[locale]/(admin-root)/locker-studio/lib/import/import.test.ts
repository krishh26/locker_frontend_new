import assert from "node:assert/strict"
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

const native = importNativeStudioDocument(sample, "Imported")
assert.equal(isImportError(native), false)
if (!isImportError(native)) {
  assert.equal(native.document.name, "Imported")
  assert.notEqual(native.document.id, sample.id)
  assert.equal(native.summary.textCount, 1)
  assert.equal(native.summary.shapeCount, 1)
}

const fabric = importNativeStudioDocument({ version: "5.3.0", objects: [{ type: "rect" }] })
assert.equal(isImportError(fabric), true)
if (isImportError(fabric)) {
  assert.match(fabric.message, /Fabric/i)
}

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
assert.equal(isImportError(claudeRelaxed), false)
if (!isImportError(claudeRelaxed)) {
  assert.equal(claudeRelaxed.summary.textCount, 1)
  assert.equal(claudeRelaxed.summary.shapeCount, 1)
  assert.equal(claudeRelaxed.summary.imageCount, 1)
  const shape = claudeRelaxed.document.pages[0].elements.find((el) => el.type === "shape")
  assert.equal(shape && shape.type === "shape" ? shape.shape : null, "ellipse")
}

const here = dirname(fileURLToPath(import.meta.url))
const newsletter = JSON.parse(
  readFileSync(join(here, "fixtures", "claude-newsletter-template.json"), "utf8"),
) as unknown
const importedNewsletter = importNativeStudioDocument(newsletter)
assert.equal(isImportError(importedNewsletter), false)
if (!isImportError(importedNewsletter)) {
  assert.ok(importedNewsletter.summary.pageCount >= 2)
  assert.ok(importedNewsletter.summary.textCount >= 2)
  assert.ok(importedNewsletter.summary.imageCount >= 2)
  assert.ok(importedNewsletter.summary.shapeCount >= 3)
  const groups = importedNewsletter.document.pages[0].elements.filter((el) => el.groupId)
  assert.ok(groups.length >= 2)
  assert.equal(new Set(groups.map((el) => el.groupId)).size, 1)
}

assert.equal(
  sanitizeSvgMarkup('<svg xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10"/></svg>')?.includes("<svg"),
  true,
)
assert.equal(sanitizeSvgMarkup("<svg><script>alert(1)</script></svg>"), null)
assert.ok(createId())

console.log("studio import tests passed")
