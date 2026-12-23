import { FRAME_PRESETS, GRID_PRESETS } from "./frames"
import { SHAPE_LIBRARY, type ShapePreset } from "./shape-library"

export type ShapeGroupId = "lines" | "basic" | "polygons" | "stars" | "arrows" | "flowchart" | "icons"

export type BrowseCategoryId =
  | "shapes"
  | "graphics"
  | "animations"
  | "photos"
  | "videos"
  | "audio"
  | "charts"
  | "forms"
  | "sheets"
  | "tables"
  | "frames"
  | "grids"
  | "mockups"
  | "3d"

export type CatalogKind = "shape" | "frame" | "grid"

export type CatalogItem = {
  id: string
  label: string
  group: ShapeGroupId | "frames" | "grids"
  browse: BrowseCategoryId
  keywords: string[]
  kind: CatalogKind
  shape?: ShapePreset
  frameId?: string
  gridId?: string
}

export type BrowseCategory = {
  id: BrowseCategoryId
  label: string
  empty: string
}

export const RECENT_ELEMENTS_KEY = "locker-studio-recent-elements"
export const RECENT_PHOTOS_KEY = "locker-studio-recent-photos"
export const RECENT_ELEMENTS_LIMIT = 12

export type RecentPhoto = {
  id: string
  label: string
  url: string
}

export const BROWSE_CATEGORIES: BrowseCategory[] = [
  { id: "shapes", label: "Shapes", empty: "No shapes match that search." },
  { id: "graphics", label: "Graphics", empty: "No graphics match that search." },
  { id: "animations", label: "Animations", empty: "No animations are available in this library yet." },
  { id: "photos", label: "Photos", empty: "No photos match that search. Upload images to reuse them here." },
  { id: "videos", label: "Videos", empty: "No videos are available in this library yet." },
  { id: "audio", label: "Audio", empty: "No audio is available in this library yet." },
  { id: "charts", label: "Charts", empty: "No charts are available in this library yet." },
  { id: "forms", label: "Forms", empty: "No forms are available in this library yet." },
  { id: "sheets", label: "Sheets", empty: "No sheets are available in this library yet." },
  { id: "tables", label: "Tables", empty: "No tables are available in this library yet." },
  { id: "frames", label: "Frames", empty: "No frames match that search." },
  { id: "grids", label: "Grids", empty: "No grids match that search." },
  { id: "mockups", label: "Mockups", empty: "No mockups are available in this library yet." },
  { id: "3d", label: "3D", empty: "No 3D elements are available in this library yet." },
]

export const SHAPE_GROUPS: { id: ShapeGroupId; label: string }[] = [
  { id: "lines", label: "Lines" },
  { id: "basic", label: "Basic Shapes" },
  { id: "polygons", label: "Polygons" },
  { id: "stars", label: "Stars" },
  { id: "arrows", label: "Arrows" },
  { id: "flowchart", label: "Flowchart Shapes" },
]

export const RECOMMENDED_ELEMENT_IDS = [
  "square",
  "circle",
  "star-5",
  "arrow-right",
  "photo-frame-rect",
  "grid-4",
  "sticker-star",
  "bubble",
]

const SHAPE_GROUP_MAP: Record<string, ShapeGroupId> = {
  Lines: "lines",
  "Basic shapes": "basic",
  Polygons: "polygons",
  Stars: "stars",
  Arrows: "arrows",
  "Flowchart shapes": "flowchart",
  Frames: "icons",
  Icons: "icons",
  Stickers: "icons",
  "Speech bubbles": "icons",
  Clouds: "icons",
}

const SHAPE_KEYWORDS: Record<string, string[]> = {
  line: ["stroke", "rule"],
  "line-thick": ["stroke", "bold"],
  "line-dashed": ["stroke", "dash"],
  "line-dotted": ["stroke", "dot"],
  square: ["rectangle", "box"],
  rounded: ["rectangle", "corner"],
  circle: ["ellipse", "round"],
  triangle: ["basic"],
  "triangle-down": ["inverted"],
  diamond: ["flowchart", "decision"],
  pill: ["flowchart", "rounded"],
  process: ["flowchart", "box"],
  decision: ["flowchart", "diamond"],
  frame: ["outline", "border"],
  "round-frame": ["outline", "circle"],
  badge: ["icon"],
  bookmark: ["icon"],
  "sticker-star": ["illustration", "sticker"],
  "sticker-cloud": ["illustration", "sticker"],
  bubble: ["speech", "illustration"],
  cloud: ["illustration"],
}

export const ELEMENT_CATALOG: CatalogItem[] = [
  ...SHAPE_LIBRARY.map((shape) => {
    const group = SHAPE_GROUP_MAP[shape.category] ?? "icons"
    return {
      id: shape.id,
      label: shape.label,
      group,
      browse: (group === "icons" ? "graphics" : "shapes") as BrowseCategoryId,
      keywords: [shape.category, ...(SHAPE_KEYWORDS[shape.id] ?? [])],
      kind: "shape" as const,
      shape,
    }
  }),
  ...FRAME_PRESETS.map((frame) => ({
    id: `photo-frame-${frame.id}`,
    label: `${frame.label} frame`,
    group: "frames" as const,
    browse: "frames" as const,
    keywords: ["photo", "image", "picture", frame.frame, frame.label],
    kind: "frame" as const,
    frameId: frame.id,
  })),
  ...GRID_PRESETS.map((grid) => ({
    id: grid.id,
    label: grid.label,
    group: "grids" as const,
    browse: "grids" as const,
    keywords: ["collage", "layout", "photos", `${grid.cells.length} frames`],
    kind: "grid" as const,
    gridId: grid.id,
  })),
]

export function browseLabel(id: BrowseCategoryId) {
  return BROWSE_CATEGORIES.find((item) => item.id === id)?.label ?? id
}

export function matchesCatalogItem(item: CatalogItem, query: string) {
  const needle = query.trim().toLowerCase()
  if (!needle) return true
  return [item.label, browseLabel(item.browse), item.group, ...item.keywords].some((value) => value.toLowerCase().includes(needle))
}

export function filterCatalog(browse: BrowseCategoryId | "all", query: string) {
  return ELEMENT_CATALOG.filter((item) => (browse === "all" || item.browse === browse) && matchesCatalogItem(item, query))
}

export function groupShapeItems(items: CatalogItem[]) {
  return SHAPE_GROUPS.map((group) => ({
    ...group,
    items: items.filter((item) => item.group === group.id),
  })).filter((group) => group.items.length > 0)
}

export function catalogItemById(id: string) {
  return ELEMENT_CATALOG.find((item) => item.id === id) ?? null
}

export function recommendedItems() {
  return RECOMMENDED_ELEMENT_IDS.map((id) => catalogItemById(id)).filter((item): item is CatalogItem => Boolean(item))
}

export function readRecentElementIds(): string[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(RECENT_ELEMENTS_KEY)
    const parsed = raw ? JSON.parse(raw) as unknown : []
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === "string") : []
  } catch {
    return []
  }
}

export function writeRecentElementIds(ids: string[]) {
  window.localStorage.setItem(RECENT_ELEMENTS_KEY, JSON.stringify(ids.slice(0, RECENT_ELEMENTS_LIMIT)))
}

export function rememberRecentElement(id: string, current = readRecentElementIds()) {
  const next = [id, ...current.filter((item) => item !== id)].slice(0, RECENT_ELEMENTS_LIMIT)
  writeRecentElementIds(next)
  return next
}

export function readRecentPhotos(): RecentPhoto[] {
  if (typeof window === "undefined") return []
  try {
    const raw = window.localStorage.getItem(RECENT_PHOTOS_KEY)
    const parsed = raw ? JSON.parse(raw) as unknown : []
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is RecentPhoto => Boolean(item && typeof item === "object" && typeof (item as RecentPhoto).id === "string" && typeof (item as RecentPhoto).url === "string"))
  } catch {
    return []
  }
}

export function rememberRecentPhoto(photo: RecentPhoto, current = readRecentPhotos()) {
  const next = [photo, ...current.filter((item) => item.id !== photo.id)].slice(0, RECENT_ELEMENTS_LIMIT)
  window.localStorage.setItem(RECENT_PHOTOS_KEY, JSON.stringify(next))
  return next
}
