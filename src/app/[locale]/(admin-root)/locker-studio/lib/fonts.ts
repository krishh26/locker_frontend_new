export type FontCategory = "sans-serif" | "serif" | "display" | "handwriting" | "monospace" | "indic"
export type FontSource = "system" | "fontsource" | "google"
export type FontStyleName = "normal" | "bold" | "italic" | "bold italic"

export type StudioFont = {
  family: string
  category: FontCategory
  source: FontSource
  weights: number[]
  italic: boolean
  subsets: string[]
  popular?: boolean
}

export const FONT_CATEGORIES: { id: FontCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "sans-serif", label: "Sans" },
  { id: "serif", label: "Serif" },
  { id: "display", label: "Display" },
  { id: "handwriting", label: "Script" },
  { id: "monospace", label: "Mono" },
  { id: "indic", label: "Indic" },
]

export const SYSTEM_FONTS: StudioFont[] = [
  { family: "Arial", category: "sans-serif", source: "system", weights: [400, 700], italic: true, subsets: ["latin"], popular: true },
  { family: "Georgia", category: "serif", source: "system", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "Times New Roman", category: "serif", source: "system", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "Verdana", category: "sans-serif", source: "system", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "Courier New", category: "monospace", source: "system", weights: [400, 700], italic: true, subsets: ["latin"] },
]

export const FONTSOURCE_FONTS: StudioFont[] = [
  { family: "Inter", category: "sans-serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"], popular: true },
  { family: "Roboto", category: "sans-serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"], popular: true },
  { family: "Open Sans", category: "sans-serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"], popular: true },
  { family: "Lato", category: "sans-serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"], popular: true },
  { family: "Montserrat", category: "sans-serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"], popular: true },
  { family: "Poppins", category: "sans-serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin", "devanagari"], popular: true },
  { family: "Nunito", category: "sans-serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "Source Sans 3", category: "sans-serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "Raleway", category: "sans-serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "Work Sans", category: "sans-serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "DM Sans", category: "sans-serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "Manrope", category: "sans-serif", source: "fontsource", weights: [400, 700], italic: false, subsets: ["latin"] },
  { family: "Nunito Sans", category: "sans-serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "Rubik", category: "sans-serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "Merriweather", category: "serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"], popular: true },
  { family: "Playfair Display", category: "serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"], popular: true },
  { family: "Libre Baskerville", category: "serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "Lora", category: "serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "Source Serif 4", category: "serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "EB Garamond", category: "serif", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "Oswald", category: "display", source: "fontsource", weights: [400, 700], italic: false, subsets: ["latin"], popular: true },
  { family: "Bebas Neue", category: "display", source: "fontsource", weights: [400], italic: false, subsets: ["latin"] },
  { family: "Anton", category: "display", source: "fontsource", weights: [400], italic: false, subsets: ["latin"] },
  { family: "Archivo Black", category: "display", source: "fontsource", weights: [400], italic: false, subsets: ["latin"] },
  { family: "Righteous", category: "display", source: "fontsource", weights: [400], italic: false, subsets: ["latin"] },
  { family: "Abril Fatface", category: "display", source: "fontsource", weights: [400], italic: false, subsets: ["latin"] },
  { family: "Caveat", category: "handwriting", source: "fontsource", weights: [400, 700], italic: false, subsets: ["latin"] },
  { family: "Pacifico", category: "handwriting", source: "fontsource", weights: [400], italic: false, subsets: ["latin"] },
  { family: "Dancing Script", category: "handwriting", source: "fontsource", weights: [400, 700], italic: false, subsets: ["latin"] },
  { family: "Great Vibes", category: "handwriting", source: "fontsource", weights: [400], italic: false, subsets: ["latin"] },
  { family: "Roboto Mono", category: "monospace", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "JetBrains Mono", category: "monospace", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "Source Code Pro", category: "monospace", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "IBM Plex Mono", category: "monospace", source: "fontsource", weights: [400, 700], italic: true, subsets: ["latin"] },
  { family: "Noto Sans Gujarati", category: "indic", source: "fontsource", weights: [400, 700], italic: false, subsets: ["gujarati", "latin"], popular: true },
  { family: "Noto Serif Gujarati", category: "indic", source: "fontsource", weights: [400, 700], italic: false, subsets: ["gujarati", "latin"] },
  { family: "Noto Sans Devanagari", category: "indic", source: "fontsource", weights: [400, 700], italic: false, subsets: ["devanagari", "latin"], popular: true },
  { family: "Noto Serif Devanagari", category: "indic", source: "fontsource", weights: [400, 700], italic: false, subsets: ["devanagari", "latin"] },
  { family: "Hind", category: "indic", source: "fontsource", weights: [400, 700], italic: false, subsets: ["devanagari", "latin"] },
  { family: "Mukta", category: "indic", source: "fontsource", weights: [400, 700], italic: false, subsets: ["devanagari", "latin"] },
]

export const LOCAL_FONTS: StudioFont[] = [...SYSTEM_FONTS, ...FONTSOURCE_FONTS]

export const STUDIO_FONTS = LOCAL_FONTS.map((font) => font.family)

export const RECENT_FONTS_KEY = "locker-studio-recent-fonts"

const SAFE_FONT_FAMILY = /^[A-Za-z0-9][A-Za-z0-9 .'-]{0,78}$/

export function isSafeFontFamily(value: unknown): value is string {
  return typeof value === "string" && SAFE_FONT_FAMILY.test(value.trim())
}

export function normalizeFontFamily(value: unknown, fallback = "Arial"): string {
  if (!isSafeFontFamily(value)) return fallback
  return value.trim()
}

export function findLocalFont(family: string): StudioFont | undefined {
  return LOCAL_FONTS.find((font) => font.family === family)
}

export function searchLocalFonts(query: string, category: FontCategory | "all" = "all"): StudioFont[] {
  const needle = query.trim().toLowerCase()
  return LOCAL_FONTS.filter((font) => {
    if (category !== "all" && font.category !== category) return false
    if (!needle) return true
    return font.family.toLowerCase().includes(needle) || font.category.includes(needle) || font.subsets.some((subset) => subset.includes(needle))
  })
}

export function fontSupportsStyle(font: StudioFont | undefined, style: FontStyleName): boolean {
  if (!font) return true
  const bold = style.includes("bold")
  const italic = style.includes("italic")
  if (bold && !font.weights.includes(700) && font.weights[0] !== 700) return false
  if (italic && !font.italic) return false
  return true
}

export function readRecentFonts(): string[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(RECENT_FONTS_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : []
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => isSafeFontFamily(item)).slice(0, 8)
  } catch {
    return []
  }
}

export function rememberRecentFont(family: string): string[] {
  if (!isSafeFontFamily(family)) return readRecentFonts()
  const next = [family, ...readRecentFonts().filter((item) => item !== family)].slice(0, 8)
  if (typeof window !== "undefined") {
    window.localStorage.setItem(RECENT_FONTS_KEY, JSON.stringify(next))
  }
  return next
}

export function googleFontsCssUrl(family: string, weights: number[] = [400, 700], italic = true): string | null {
  if (!isSafeFontFamily(family)) return null
  const unique = [...new Set(weights.filter((weight) => weight === 400 || weight === 700))]
  const resolved = unique.length ? unique : [400]
  const familyParam = family.trim().replace(/ /g, "+")
  if (italic) {
    const pairs = resolved.flatMap((weight) => [`0,${weight}`, `1,${weight}`]).join(";")
    return `https://fonts.googleapis.com/css2?family=${familyParam}:ital,wght@${pairs}&display=swap`
  }
  return `https://fonts.googleapis.com/css2?family=${familyParam}:wght@${resolved.join(";")}&display=swap`
}
