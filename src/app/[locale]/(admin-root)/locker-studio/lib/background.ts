import type { StudioDocument, StudioPage } from "./document"

export const DEFAULT_PAGE_BACKGROUND = "#ffffff"
export const RECENT_BACKGROUND_COLORS_KEY = "locker-studio-recent-bg-colors"

export type NamedBackgroundColor = { name: string; hex: string }

export const NAMED_BACKGROUND_COLORS: NamedBackgroundColor[] = [
  { name: "White", hex: "#ffffff" },
  { name: "Snow", hex: "#f8fafc" },
  { name: "Slate", hex: "#f1f5f9" },
  { name: "Silver", hex: "#e2e8f0" },
  { name: "Grey", hex: "#94a3b8" },
  { name: "Charcoal", hex: "#334155" },
  { name: "Black", hex: "#111827" },
  { name: "Navy", hex: "#1e3a8a" },
  { name: "Locker blue", hex: "#004aad" },
  { name: "Sky", hex: "#dbeafe" },
  { name: "Blue", hex: "#2563eb" },
  { name: "Teal", hex: "#0f766e" },
  { name: "Mint", hex: "#dcfce7" },
  { name: "Green", hex: "#16a34a" },
  { name: "Cream", hex: "#fffbeb" },
  { name: "Amber", hex: "#fef3c7" },
  { name: "Gold", hex: "#d97706" },
  { name: "Rose", hex: "#fee2e2" },
  { name: "Red", hex: "#dc2626" },
  { name: "Pink", hex: "#fce7f3" },
  { name: "Purple", hex: "#7c3aed" },
  { name: "Lavender", hex: "#ede9fe" },
]

export const BACKGROUND_SWATCHES = NAMED_BACKGROUND_COLORS.map((item) => item.hex)

export const DEFAULT_SOLID_COLORS = {
  neutral: ["#ffffff", "#f8fafc", "#e2e8f0", "#94a3b8", "#334155", "#111827"],
  warm: ["#fffbeb", "#fef3c7", "#fdba74", "#d97706", "#9a3412", "#7f1d1d"],
  cool: ["#eff6ff", "#dbeafe", "#93c5fd", "#2563eb", "#1e3a8a", "#0f766e"],
  vibrant: ["#fce7f3", "#f472b6", "#c084fc", "#7c3aed", "#22c55e", "#eab308"],
}

export const GRADIENT_PRESETS = [
  { from: "#1d4ed8", to: "#dbeafe", label: "Blue gradient" },
  { from: "#f59e0b", to: "#0f172a", label: "Amber gradient" },
  { from: "#fdf2f8", to: "#9d174d", label: "Rose gradient" },
  { from: "#ecfeff", to: "#0f766e", label: "Teal gradient" },
  { from: "#f8fafc", to: "#004aad", label: "Locker gradient" },
  { from: "#111827", to: "#7c3aed", label: "Night gradient" },
]

export function parseBackgroundHex(value: string): string | null {
  const trimmed = value.trim()
  const raw = trimmed.startsWith("#") ? trimmed.slice(1) : trimmed
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw.split("").map((digit) => `${digit}${digit}`).join("").toLowerCase()}`
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) return `#${raw.toLowerCase()}`
  return null
}

export function normalizePageBackground(value: unknown): string {
  if (typeof value !== "string") return DEFAULT_PAGE_BACKGROUND
  return parseBackgroundHex(value) ?? (value.trim() ? value.trim().slice(0, 40) : DEFAULT_PAGE_BACKGROUND)
}

export function withDefaultPageBackgrounds(document: StudioDocument): StudioDocument {
  return {
    ...document,
    pages: document.pages.map((page) => ({
      ...page,
      background: normalizePageBackground(page.background),
    })),
  }
}

export function parseRgbChannel(value: string): number | null {
  if (value.trim() === "") return null
  const next = Number(value)
  if (!Number.isFinite(next)) return null
  if (next < 0 || next > 255) return null
  return Math.round(next)
}

export function rgbToBackgroundHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, "0")).join("")}`
}

export function searchBackgroundColors(query: string): NamedBackgroundColor[] {
  const needle = query.trim().toLowerCase()
  if (!needle) return NAMED_BACKGROUND_COLORS
  const hex = parseBackgroundHex(needle)
  return NAMED_BACKGROUND_COLORS.filter((item) => {
    if (item.name.toLowerCase().includes(needle)) return true
    if (item.hex.includes(needle.replace(/^#/, ""))) return true
    return hex != null && item.hex === hex
  })
}

function pushColor(target: string[], value: unknown) {
  if (typeof value !== "string") return
  const parsed = parseBackgroundHex(value)
  if (parsed && !target.includes(parsed)) target.push(parsed)
}

export function extractDesignColors(document: StudioDocument | { pages: StudioPage[] }): string[] {
  const colors: string[] = []
  for (const page of document.pages) {
    pushColor(colors, page.background)
    pushColor(colors, page.gradientFrom)
    pushColor(colors, page.gradientTo)
    for (const element of page.elements) {
      pushColor(colors, element.fill)
      pushColor(colors, element.stroke)
      if (element.type === "text") pushColor(colors, element.background)
    }
  }
  return colors.slice(0, 18)
}

export function collectDesignImageSources(document: StudioDocument | { pages: StudioPage[] }): string[] {
  const sources: string[] = []
  for (const page of document.pages) {
    if (page.backgroundImage && !sources.includes(page.backgroundImage)) sources.push(page.backgroundImage)
    for (const element of page.elements) {
      if (element.type === "image" && element.src && !sources.includes(element.src)) sources.push(element.src)
    }
  }
  return sources.slice(0, 6)
}

export function readRecentBackgroundColors(): string[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(RECENT_BACKGROUND_COLORS_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === "string" && Boolean(parseBackgroundHex(item))).slice(0, 10)
  } catch {
    return []
  }
}

export function rememberBackgroundColor(color: string): string[] {
  const parsed = parseBackgroundHex(color)
  if (!parsed) return readRecentBackgroundColors()
  const next = [parsed, ...readRecentBackgroundColors().filter((item) => item !== parsed)].slice(0, 10)
  if (typeof window !== "undefined") {
    window.localStorage.setItem(RECENT_BACKGROUND_COLORS_KEY, JSON.stringify(next))
  }
  return next
}

export function readBrandBackgroundColors(): string[] {
  if (typeof window === "undefined") return ["#004aad"]
  const styles = window.getComputedStyle(document.documentElement)
  const values = ["--primary", "--secondary", "--accent"]
    .map((name) => parseBackgroundHex(styles.getPropertyValue(name)))
    .filter((item): item is string => Boolean(item))
  return [...new Set(values.length ? values : ["#004aad"])]
}

function quantize(channel: number) {
  return Math.max(0, Math.min(255, Math.round(channel / 32) * 32))
}

export async function extractPhotoPalette(src: string): Promise<string[]> {
  if (typeof document === "undefined" || !src) return []
  const image = await new Promise<HTMLImageElement | null>((resolve) => {
    const load = (withCors: boolean) => {
      const img = new window.Image()
      if (withCors) img.crossOrigin = "anonymous"
      img.onload = () => resolve(img)
      img.onerror = () => {
        if (withCors) load(false)
        else resolve(null)
      }
      img.src = src
    }
    load(!src.startsWith("data:"))
  })
  if (!image) return []
  try {
    const canvas = document.createElement("canvas")
    canvas.width = 24
    canvas.height = 24
    const ctx = canvas.getContext("2d")
    if (!ctx) return []
    ctx.drawImage(image, 0, 0, 24, 24)
    const pixels = ctx.getImageData(0, 0, 24, 24).data
    const counts = new Map<string, number>()
    for (let i = 0; i < pixels.length; i += 16) {
      if (pixels[i + 3] < 200) continue
      const hex = rgbToBackgroundHex(quantize(pixels[i]), quantize(pixels[i + 1]), quantize(pixels[i + 2]))
      counts.set(hex, (counts.get(hex) ?? 0) + 1)
    }
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([hex]) => hex)
      .slice(0, 6)
  } catch {
    return []
  }
}
