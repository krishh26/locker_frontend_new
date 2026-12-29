import type { StudioDocument } from "./document"
import { FONTSOURCE_LOADERS } from "./fontsource-loaders"
import {
  findLocalFont,
  googleFontsCssUrl,
  isSafeFontFamily,
  type FontStyleName,
} from "./fonts"

const loadedFaces = new Map<string, Promise<boolean>>()
const injectedStylesheets = new Set<string>()
const readyFamilies = new Set<string>()

function faceKey(family: string, weight: number, italic: boolean) {
  return `${family}|${weight}|${italic ? "italic" : "normal"}`
}

function cssFontSpec(family: string, weight: number, italic: boolean) {
  return `${italic ? "italic" : "normal"} ${weight} 16px "${family}"`
}

async function waitForFace(family: string, weight: number, italic: boolean): Promise<boolean> {
  if (typeof document === "undefined" || !document.fonts) return true
  try {
    const faces = await document.fonts.load(cssFontSpec(family, weight, italic))
    await document.fonts.ready
    return faces.length > 0 || document.fonts.check(cssFontSpec(family, weight, italic))
  } catch {
    return false
  }
}

function injectStylesheet(href: string): Promise<void> {
  if (typeof document === "undefined") return Promise.resolve()
  if (injectedStylesheets.has(href)) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`link[data-studio-font="${href}"]`)
    if (existing) {
      injectedStylesheets.add(href)
      resolve()
      return
    }
    const link = document.createElement("link")
    link.rel = "stylesheet"
    link.href = href
    link.dataset.studioFont = href
    link.onload = () => {
      injectedStylesheets.add(href)
      resolve()
    }
    link.onerror = () => reject(new Error("Could not load font stylesheet"))
    document.head.appendChild(link)
  })
}

async function loadFontsourceFace(family: string, weight: number, italic: boolean): Promise<boolean> {
  const loader = FONTSOURCE_LOADERS[family]
  if (!loader) return false
  try {
    if (italic && weight >= 700 && loader.boldItalic) await loader.boldItalic()
    else if (italic && loader.italic) await loader.italic()
    else if (weight >= 700 && loader.bold) await loader.bold()
    else await loader.regular()
    if (weight >= 700 && !italic && loader.bold) await loader.bold()
    await loader.regular()
    return waitForFace(family, weight >= 700 && loader.bold ? 700 : 400, italic && Boolean(loader.italic || loader.boldItalic))
  } catch {
    return false
  }
}

async function loadGoogleFace(family: string, weight: number, italic: boolean): Promise<boolean> {
  const font = findLocalFont(family)
  const href = googleFontsCssUrl(family, font?.weights ?? [400, 700], italic || Boolean(font?.italic))
  if (!href) return false
  try {
    await injectStylesheet(href)
    const loaded = await waitForFace(family, weight, italic)
    if (loaded || !italic) return loaded
    const fallbackHref = googleFontsCssUrl(family, [400, 700], false)
    if (!fallbackHref) return false
    await injectStylesheet(fallbackHref)
    return waitForFace(family, weight, false)
  } catch {
    return false
  }
}

export function isStudioFontReady(family: string): boolean {
  return readyFamilies.has(family) || findLocalFont(family)?.source === "system"
}

export async function loadStudioFont(family: string, style: FontStyleName = "normal"): Promise<boolean> {
  if (!isSafeFontFamily(family)) return false
  const local = findLocalFont(family)
  if (local?.source === "system") {
    readyFamilies.add(family)
    return true
  }
  const weight = style.includes("bold") ? 700 : 400
  const italic = style.includes("italic")
  const key = faceKey(family, weight, italic)
  const pending = loadedFaces.get(key)
  if (pending) return pending

  const task = (async () => {
    const loaded = local?.source === "fontsource"
      ? await loadFontsourceFace(family, weight, italic)
      : await loadGoogleFace(family, weight, italic)
    if (loaded) readyFamilies.add(family)
    return loaded
  })()

  loadedFaces.set(key, task)
  const ok = await task
  if (!ok) loadedFaces.delete(key)
  return ok
}

export async function preloadStudioFont(family: string, style: FontStyleName = "normal"): Promise<boolean> {
  return loadStudioFont(family, style)
}

export async function preloadDocumentFonts(document: StudioDocument): Promise<void> {
  const jobs: Promise<boolean>[] = []
  for (const page of document.pages) {
    for (const element of page.elements) {
      if (element.type !== "text") continue
      jobs.push(loadStudioFont(element.fontFamily, element.fontStyle))
    }
  }
  await Promise.all(jobs)
}

export function resetStudioFontCache() {
  loadedFaces.clear()
  readyFamilies.clear()
}
