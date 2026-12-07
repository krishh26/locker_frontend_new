import { createShapeElement, type ShapeElement } from "./document"

const black = { fill: "#111827", stroke: "#111827", strokeWidth: 0 }

export type ShapePreset = {
  id: string
  label: string
  category: string
  element: () => ShapeElement
}

const box = { width: 140, height: 140, ...black }

export const SHAPE_LIBRARY: ShapePreset[] = [
  { id: "line", label: "Line", category: "Lines", element: () => createShapeElement("line", { width: 220, height: 12, strokeWidth: 3, fill: "#111827", stroke: "#111827" }) },
  { id: "line-thick", label: "Thick line", category: "Lines", element: () => createShapeElement("line", { width: 220, height: 16, strokeWidth: 8, fill: "#111827", stroke: "#111827" }) },
  { id: "line-dashed", label: "Dashed line", category: "Lines", element: () => createShapeElement("line", { width: 220, height: 12, strokeWidth: 3, dash: "dashed", fill: "#111827", stroke: "#111827" }) },
  { id: "line-dotted", label: "Dotted line", category: "Lines", element: () => createShapeElement("line", { width: 220, height: 12, strokeWidth: 4, dash: "dotted", fill: "#111827", stroke: "#111827" }) },
  { id: "square", label: "Square", category: "Basic shapes", element: () => createShapeElement("rect", { ...box, cornerRadius: 0 }) },
  { id: "rounded", label: "Rounded square", category: "Basic shapes", element: () => createShapeElement("rect", { ...box, cornerRadius: 28 }) },
  { id: "circle", label: "Circle", category: "Basic shapes", element: () => createShapeElement("ellipse", box) },
  { id: "triangle", label: "Triangle", category: "Basic shapes", element: () => createShapeElement("triangle", box) },
  { id: "triangle-down", label: "Inverted triangle", category: "Basic shapes", element: () => createShapeElement("triangle", { ...box, rotation: 180 }) },
  { id: "pentagon", label: "Pentagon", category: "Polygons", element: () => createShapeElement("polygon", { ...box, sides: 5 }) },
  { id: "hexagon", label: "Hexagon", category: "Polygons", element: () => createShapeElement("polygon", { ...box, sides: 6 }) },
  { id: "heptagon", label: "Heptagon", category: "Polygons", element: () => createShapeElement("polygon", { ...box, sides: 7 }) },
  { id: "octagon", label: "Octagon", category: "Polygons", element: () => createShapeElement("polygon", { ...box, sides: 8 }) },
  { id: "star-4", label: "4 point star", category: "Stars", element: () => createShapeElement("star", { ...box, starPoints: 4 }) },
  { id: "star-5", label: "5 point star", category: "Stars", element: () => createShapeElement("star", { ...box, starPoints: 5 }) },
  { id: "star-6", label: "6 point star", category: "Stars", element: () => createShapeElement("star", { ...box, starPoints: 6 }) },
  { id: "star-8", label: "8 point star", category: "Stars", element: () => createShapeElement("star", { ...box, starPoints: 8 }) },
  { id: "arrow-right", label: "Arrow right", category: "Arrows", element: () => createShapeElement("arrow", { width: 180, height: 48, rotation: 0, fill: "#111827", stroke: "#111827", strokeWidth: 10 }) },
  { id: "arrow-left", label: "Arrow left", category: "Arrows", element: () => createShapeElement("arrow", { width: 180, height: 48, rotation: 180, fill: "#111827", stroke: "#111827", strokeWidth: 10 }) },
  { id: "arrow-up", label: "Arrow up", category: "Arrows", element: () => createShapeElement("arrow", { width: 180, height: 48, rotation: -90, fill: "#111827", stroke: "#111827", strokeWidth: 10 }) },
  { id: "arrow-down", label: "Arrow down", category: "Arrows", element: () => createShapeElement("arrow", { width: 180, height: 48, rotation: 90, fill: "#111827", stroke: "#111827", strokeWidth: 10 }) },
  { id: "diamond", label: "Diamond", category: "Flowchart shapes", element: () => createShapeElement("polygon", { ...box, sides: 4 }) },
  { id: "pill", label: "Pill", category: "Flowchart shapes", element: () => createShapeElement("rect", { width: 180, height: 72, cornerRadius: 36, ...black }) },
  { id: "process", label: "Process", category: "Flowchart shapes", element: () => createShapeElement("rect", { width: 180, height: 90, cornerRadius: 4, ...black }) },
  { id: "decision", label: "Decision", category: "Flowchart shapes", element: () => createShapeElement("polygon", { width: 160, height: 120, sides: 4, ...black }) },
  { id: "bubble", label: "Speech bubble", category: "Speech bubbles", element: () => createShapeElement("bubble", { ...box, variant: 0 }) },
  { id: "bubble-round", label: "Round bubble", category: "Speech bubbles", element: () => createShapeElement("bubble", { ...box, variant: 1 }) },
  { id: "thought", label: "Thought bubble", category: "Speech bubbles", element: () => createShapeElement("bubble", { ...box, variant: 2 }) },
  { id: "bubble-oval", label: "Oval bubble", category: "Speech bubbles", element: () => createShapeElement("bubble", { ...box, variant: 3 }) },
  { id: "cloud", label: "Cloud", category: "Clouds", element: () => createShapeElement("cloud", { width: 180, height: 110, ...black }) },
  { id: "frame", label: "Frame", category: "Frames", element: () => createShapeElement("rect", { width: 220, height: 160, fill: "transparent", stroke: "#111827", strokeWidth: 4, cornerRadius: 0 }) },
  { id: "round-frame", label: "Round frame", category: "Frames", element: () => createShapeElement("ellipse", { width: 160, height: 160, fill: "transparent", stroke: "#111827", strokeWidth: 4 }) },
  { id: "badge", label: "Badge", category: "Icons", element: () => createShapeElement("ellipse", { width: 96, height: 96, fill: "#1d4ed8", stroke: "#1e3a8a", strokeWidth: 4 }) },
  { id: "bookmark", label: "Bookmark", category: "Icons", element: () => createShapeElement("polygon", { width: 72, height: 120, sides: 5, fill: "#b45309", stroke: "#b45309", strokeWidth: 0 }) },
  { id: "sticker-star", label: "Star sticker", category: "Stickers", element: () => createShapeElement("star", { width: 120, height: 120, starPoints: 5, fill: "#f59e0b", stroke: "#b45309", strokeWidth: 2 }) },
  { id: "sticker-cloud", label: "Cloud sticker", category: "Stickers", element: () => createShapeElement("cloud", { width: 160, height: 100, fill: "#e0f2fe", stroke: "#0369a1", strokeWidth: 2 }) },
]

export const SHAPE_CATEGORIES = [
  "Lines",
  "Basic shapes",
  "Polygons",
  "Stars",
  "Arrows",
  "Flowchart shapes",
  "Speech bubbles",
  "Clouds",
  "Frames",
  "Icons",
  "Stickers",
]
