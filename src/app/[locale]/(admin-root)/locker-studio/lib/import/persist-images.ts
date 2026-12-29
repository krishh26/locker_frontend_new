import type { StudioDocument } from "../document"

function dataUrlToFile(dataUrl: string, filename: string): File | null {
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg|jpg|webp|gif));base64,(.+)$/)
  if (!match) return null
  const mime = match[1] === "image/jpg" ? "image/jpeg" : match[1]
  const binary = atob(match[2].replace(/\s/g, ""))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i)
  const extension = mime.split("/")[1] || "png"
  return new File([bytes], `${filename}.${extension}`, { type: mime })
}

/** Upload imported bitmap data URLs through the existing studio asset API. */
export async function persistImportedImages(
  document: StudioDocument,
  upload: (file: File) => Promise<string>,
): Promise<{ document: StudioDocument; warnings: string[] }> {
  const warnings: string[] = []
  const pages = []
  for (const page of document.pages) {
    const elements = []
    for (const element of page.elements) {
      if (element.type !== "image" || !element.src.startsWith("data:image/")) {
        elements.push(element)
        continue
      }
      const file = dataUrlToFile(element.src, `import-${element.id}`)
      if (!file) {
        warnings.push("An imported image could not be prepared for upload.")
        elements.push(element)
        continue
      }
      try {
        const url = await upload(file)
        elements.push({ ...element, src: url })
      } catch {
        warnings.push("An imported image stayed inline because asset upload failed. Saving the document will retry secure storage.")
        elements.push(element)
      }
    }
    pages.push({ ...page, elements })
  }
  return { document: { ...document, pages }, warnings }
}
