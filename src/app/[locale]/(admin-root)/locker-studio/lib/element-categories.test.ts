import { describe, expect, it } from "vitest"
import {
  BROWSE_CATEGORIES,
  ELEMENT_CATALOG,
  filterCatalog,
  groupShapeItems,
  recommendedItems,
} from "./element-categories"
import { SHAPE_LIBRARY } from "./shape-library"
import { FRAME_PRESETS, GRID_PRESETS } from "./frames"

describe("element categories", () => {
  it("keeps every existing shape, frame, and grid in the catalog once", () => {
    const ids = ELEMENT_CATALOG.map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(SHAPE_LIBRARY.every((shape) => ids.includes(shape.id))).toBe(true)
    expect(FRAME_PRESETS.every((frame) => ids.includes(`photo-frame-${frame.id}`))).toBe(true)
    expect(GRID_PRESETS.every((grid) => ids.includes(grid.id))).toBe(true)
  })

  it("maps browse categories and keeps shape groups searchable", () => {
    expect(BROWSE_CATEGORIES.map((item) => item.id)).toEqual([
      "shapes",
      "graphics",
      "animations",
      "photos",
      "videos",
      "audio",
      "charts",
      "forms",
      "sheets",
      "tables",
      "frames",
      "grids",
      "mockups",
      "3d",
    ])
    expect(filterCatalog("shapes", "").every((item) => item.browse === "shapes")).toBe(true)
    expect(filterCatalog("all", "dashed").some((item) => item.id === "line-dashed")).toBe(true)
    expect(filterCatalog("frames", "circle").some((item) => item.frameId === "circle")).toBe(true)
    expect(filterCatalog("grids", "collage").length).toBe(GRID_PRESETS.length)
    expect(filterCatalog("graphics", "sticker").length).toBeGreaterThan(0)
    expect(filterCatalog("videos", "")).toHaveLength(0)
    expect(groupShapeItems(filterCatalog("shapes", "")).map((group) => group.id)).toEqual([
      "lines",
      "basic",
      "polygons",
      "stars",
      "arrows",
      "flowchart",
    ])
    expect(recommendedItems().length).toBeGreaterThan(0)
  })
})
