import { describe, expect, it } from "vitest"
import JSZip from "jszip"
import { parseCanvaUrl } from "./canva-url"
import { importPptxFile } from "./pptx"
import { isImportError } from "./index"
import { parseXml } from "./xml"

const PNG_1X1 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="

async function buildPptx(): Promise<File> {
  const zip = new JSZip()
  zip.file(
    "[Content_Types].xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="png" ContentType="image/png"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
  <Override PartName="/ppt/slides/slide1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>
</Types>`,
  )
  zip.file(
    "ppt/presentation.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<p:presentation xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <p:sldIdLst><p:sldId id="256" r:id="rId2"/></p:sldIdLst>
  <p:sldSz cx="12192000" cy="6858000"/>
</p:presentation>`,
  )
  zip.file(
    "ppt/_rels/presentation.xml.rels",
    `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide1.xml"/>
</Relationships>`,
  )
  zip.file(
    "ppt/slides/slide1.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <p:cSld>
    <p:bg><p:bgPr><a:solidFill><a:srgbClr val="F8FAFC"/></a:solidFill></p:bgPr></p:bg>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr/>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="2" name="Title"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>
        <p:spPr>
          <a:xfrm><a:off x="952500" y="476250"/><a:ext cx="3810000" cy="762000"/></a:xfrm>
          <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        </p:spPr>
        <p:txBody>
          <a:bodyPr/><a:lstStyle/>
          <a:p>
            <a:pPr algn="l"/>
            <a:r>
              <a:rPr sz="3200" b="1"><a:solidFill><a:srgbClr val="111827"/></a:solidFill><a:latin typeface="Arial"/></a:rPr>
              <a:t>Hello Canva</a:t>
            </a:r>
          </a:p>
        </p:txBody>
      </p:sp>
      <p:sp>
        <p:nvSpPr><p:cNvPr id="3" name="Box"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>
        <p:spPr>
          <a:xfrm><a:off x="952500" y="1905000"/><a:ext cx="1905000" cy="952500"/></a:xfrm>
          <a:prstGeom prst="ellipse"><a:avLst/></a:prstGeom>
          <a:solidFill><a:srgbClr val="2563EB"/></a:solidFill>
        </p:spPr>
      </p:sp>
      <p:pic>
        <p:nvPicPr><p:cNvPr id="4" name="Photo"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>
        <p:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
        <p:spPr>
          <a:xfrm><a:off x="3810000" y="1905000"/><a:ext cx="1905000" cy="1905000"/></a:xfrm>
        </p:spPr>
      </p:pic>
    </p:spTree>
  </p:cSld>
</p:sld>`,
  )
  zip.file(
    "ppt/slides/_rels/slide1.xml.rels",
    `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image1.png"/>
</Relationships>`,
  )
  zip.file("ppt/media/image1.png", Uint8Array.from(atob(PNG_1X1), (c) => c.charCodeAt(0)))
  const blob = await zip.generateAsync({ type: "blob" })
  return new File([blob], "canva-export.pptx", {
    type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  })
}

describe("canva url validation", () => {
  it("accepts public Canva design and short links", () => {
    const design = parseCanvaUrl("https://www.canva.com/design/DAFVztcvd9z/view")
    expect(design.ok).toBe(true)
    if (design.ok) expect(design.designId).toBe("DAFVztcvd9z")
    expect(parseCanvaUrl("https://canva.link/abc123").ok).toBe(true)
  })

  it("rejects non-Canva and unsafe URLs", () => {
    expect(parseCanvaUrl("https://example.com/design/DAFVztcvd9z").ok).toBe(false)
    expect(parseCanvaUrl("http://www.canva.com/design/DAFVztcvd9z/view").ok).toBe(false)
    expect(parseCanvaUrl("javascript:alert(1)").ok).toBe(false)
  })
})

describe("pptx import", () => {
  it("parses office xml locally", () => {
    const node = parseXml(`<p:sldSz cx="10" cy="20"/>`)
    expect(node?.attrs.cx).toBe("10")
  })

  it("converts slides into native editable objects", async () => {
    const file = await buildPptx()
    const result = await importPptxFile(file, "Imported deck")
    expect(isImportError(result)).toBe(false)
    if (isImportError(result)) return
    expect(result.document.schemaVersion).toBe(1)
    expect(result.document.name).toBe("Imported deck")
    expect(result.document.pages).toHaveLength(1)
    expect(result.document.pages[0].width).toBe(1280)
    expect(result.document.pages[0].height).toBe(720)
    expect(result.document.pages[0].background).toBe("#f8fafc")
    const text = result.document.pages[0].elements.find((el) => el.type === "text")
    const shape = result.document.pages[0].elements.find((el) => el.type === "shape")
    const image = result.document.pages[0].elements.find((el) => el.type === "image")
    expect(text && text.type === "text" ? text.text : "").toBe("Hello Canva")
    expect(text && text.type === "text" ? text.x : 0).toBe(100)
    expect(shape && shape.type === "shape" ? shape.shape : "").toBe("ellipse")
    expect(image && image.type === "image" ? image.src.startsWith("data:image/png") : false).toBe(true)
    expect(result.summary.format).toBe("pptx")
    expect(result.summary.textCount).toBe(1)
    expect(result.summary.shapeCount).toBe(1)
    expect(result.summary.imageCount).toBe(1)
  })

  it("rejects non-pptx files", async () => {
    const file = new File(["not a zip"], "notes.txt", { type: "text/plain" })
    const result = await importPptxFile(file)
    expect(isImportError(result)).toBe(true)
  })
})
