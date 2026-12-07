"use client"

import { useMemo, useState } from "react"
import {
  ImagePlus,
  LayoutTemplate,
  PaintBucket,
  Shapes,
  Type,
  Wrench,
  X,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { createImageElement, createTextElement, type StudioElement } from "../lib/document"
import { STUDIO_FONTS } from "../lib/fonts"
import { SHAPE_CATEGORIES, SHAPE_LIBRARY } from "../lib/shape-library"
import { STUDIO_TEMPLATES, TEMPLATE_CATEGORIES, type StudioTemplate } from "../lib/templates"
import { StudioIconButton } from "./studio-icon-button"

export type StudioPanel = "templates" | "elements" | "text" | "uploads" | "background" | "tools" | null

const SWATCHES = ["#ffffff", "#f8fafc", "#fef3c7", "#dbeafe", "#dcfce7", "#fee2e2", "#1e3a8a", "#111827"]

const NAV = [
  { id: "templates" as const, label: "Templates", icon: LayoutTemplate },
  { id: "elements" as const, label: "Elements", icon: Shapes },
  { id: "text" as const, label: "Text", icon: Type },
  { id: "uploads" as const, label: "Uploads", icon: ImagePlus },
  { id: "background" as const, label: "Background", icon: PaintBucket },
  { id: "tools" as const, label: "Tools", icon: Wrench },
]

export function StudioTools({
  onAdd,
  onInsertTemplate,
  onReplaceTemplate,
  onUpload,
  onBackground,
  onBackgroundImage,
  onGradient,
  onBackgroundFit,
  onPattern,
  onResetBackground,
  onBackgroundAll,
  background,
  backgroundImage,
  uploads,
  uploading,
  uploadError,
  onDuplicate,
  onDelete,
  canEditSelection,
}: {
  onAdd: (element: StudioElement) => void
  onInsertTemplate: (template: StudioTemplate) => void
  onReplaceTemplate: (template: StudioTemplate) => void
  onUpload: () => void
  onBackground: (color: string) => void
  onBackgroundImage: () => void
  onGradient: (from: string, to: string) => void
  onBackgroundFit: (fit: "fill" | "contain" | "cover") => void
  onPattern: (pattern: "dots" | "stripes" | "grid" | undefined) => void
  onResetBackground: () => void
  onBackgroundAll: (color: string) => void
  background: string
  backgroundImage?: string
  uploads: { src: string }[]
  uploading: boolean
  uploadError: string | null
  onDuplicate: () => void
  onDelete: () => void
  canEditSelection: boolean
}) {
  const [panel, setPanel] = useState<StudioPanel>(null)
  const [query, setQuery] = useState("")
  const [recentColors, setRecentColors] = useState<string[]>([])

  const open = (next: Exclude<StudioPanel, null>) => {
    setQuery("")
    setPanel((current) => (current === next ? null : next))
  }

  const paint = (color: string) => {
    onBackground(color)
    setRecentColors((current) => [color, ...current.filter((item) => item !== color)].slice(0, 8))
  }

  const title = NAV.find((item) => item.id === panel)?.label ?? ""

  return (
    <div className="relative flex h-full shrink-0">
      <nav aria-label="Design tools" className="flex w-[72px] shrink-0 flex-col items-center gap-1 border-r bg-card py-2">
        {NAV.map((item) => {
          const Icon = item.icon
          return (
            <StudioIconButton
              key={item.id}
              label={item.label}
              side="right"
              variant={panel === item.id ? "secondary" : "ghost"}
              className={cn("size-11", panel === item.id && "bg-accent text-accent-foreground")}
              aria-pressed={panel === item.id}
              onClick={() => open(item.id)}
            >
              <Icon className="size-5" />
            </StudioIconButton>
          )
        })}
      </nav>

      {panel ? (
        <section
          aria-label={title}
          className="flex h-full w-[min(320px,calc(100vw-5.5rem))] flex-col border-r bg-card shadow-sm max-md:absolute max-md:left-[72px] max-md:top-0 max-md:z-20 md:w-[300px] xl:w-[320px]"
        >
          <header className="flex items-center justify-between border-b px-3 py-2">
            <h2 className="text-sm font-semibold">{title}</h2>
            <StudioIconButton label="Close panel" side="bottom" onClick={() => setPanel(null)}>
              <X className="size-4" />
            </StudioIconButton>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            {panel === "text" ? <TextPanel query={query} setQuery={setQuery} onAdd={onAdd} /> : null}
            {panel === "elements" ? <ElementsPanel query={query} setQuery={setQuery} onAdd={onAdd} /> : null}
            {panel === "templates" ? <TemplatesPanel query={query} setQuery={setQuery} onInsert={onInsertTemplate} onReplace={onReplaceTemplate} /> : null}
            {panel === "uploads" ? (
              <UploadsPanel uploads={uploads} uploading={uploading} uploadError={uploadError} onUpload={onUpload} onAdd={onAdd} />
            ) : null}
            {panel === "background" ? (
              <BackgroundPanel
                background={background}
                backgroundImage={backgroundImage}
                recentColors={recentColors}
                onPaint={paint}
                onGradient={onGradient}
                onFit={onBackgroundFit}
                onPattern={onPattern}
                onUpload={onBackgroundImage}
                onReset={onResetBackground}
                onAll={() => onBackgroundAll(background)}
              />
            ) : null}
            {panel === "tools" ? (
              <ToolsPanel canEditSelection={canEditSelection} onDuplicate={onDuplicate} onDelete={onDelete} />
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  )
}

function TextPanel({
  query,
  setQuery,
  onAdd,
}: {
  query: string
  setQuery: (value: string) => void
  onAdd: (element: StudioElement) => void
}) {
  const fonts = useMemo(
    () => STUDIO_FONTS.filter((font) => font.toLowerCase().includes(query.trim().toLowerCase())),
    [query],
  )
  return (
    <div className="space-y-4">
      <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search fonts" aria-label="Search fonts" />
      <Button className="w-full" onClick={() => onAdd(createTextElement({ text: "Add a text box", fontSize: 24, width: 360, height: 64, y: 80 }))}>
        Add a text box
      </Button>
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase text-muted-foreground">Text styles</p>
        <button type="button" className="w-full rounded-lg border px-3 py-4 text-left hover:bg-muted" onClick={() => onAdd(createTextElement({ text: "Heading", fontSize: 40, fontStyle: "bold", y: 48 }))}>
          <span className="block text-3xl font-bold">Add a heading</span>
        </button>
        <button type="button" className="w-full rounded-lg border px-3 py-3 text-left hover:bg-muted" onClick={() => onAdd(createTextElement({ text: "Subheading", fontSize: 24, fontStyle: "bold", y: 110 }))}>
          <span className="block text-xl font-semibold">Add a subheading</span>
        </button>
        <button type="button" className="w-full rounded-lg border px-3 py-3 text-left hover:bg-muted" onClick={() => onAdd(createTextElement({ text: "Body text", fontSize: 16, fontStyle: "normal", width: 420, height: 90, y: 170 }))}>
          <span className="block text-sm">Add body text</span>
        </button>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase text-muted-foreground">Fonts</p>
        {fonts.map((font) => (
          <button
            key={font}
            type="button"
            className="w-full rounded-md border px-3 py-2 text-left text-sm hover:bg-muted"
            style={{ fontFamily: font }}
            onClick={() => onAdd(createTextElement({ text: font, fontFamily: font, fontSize: 28, width: 420, y: 80 }))}
          >
            {font}
          </button>
        ))}
        {fonts.length === 0 ? <p className="text-sm text-muted-foreground">No matching fonts.</p> : null}
      </div>
    </div>
  )
}

function ElementsPanel({
  query,
  setQuery,
  onAdd,
}: {
  query: string
  setQuery: (value: string) => void
  onAdd: (element: StudioElement) => void
}) {
  const needle = query.trim().toLowerCase()
  const groups = SHAPE_CATEGORIES
  return (
    <div className="space-y-4">
      <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search elements" aria-label="Search elements" />
      {groups.map((category) => {
        const items = SHAPE_LIBRARY.filter((shape) => shape.category === category && shape.label.toLowerCase().includes(needle))
        if (items.length === 0) return null
        return (
          <div key={category}>
            <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">{category}</p>
            <div className="grid grid-cols-4 gap-2">
              {items.map((shape) => (
                <button
                  key={shape.id}
                  type="button"
                  aria-label={shape.label}
                  title={shape.label}
                  className="flex aspect-square items-center justify-center rounded-lg border hover:bg-muted"
                  onClick={() => onAdd(shape.element())}
                >
                  <ShapeGlyph id={shape.id} />
                </button>
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function ShapeGlyph({ id }: { id: string }) {
  if (id.startsWith("line")) {
    const dash = id.includes("dotted") ? "2 4" : id.includes("dashed") ? "6 4" : undefined
    const thick = id.includes("thick")
    return (
      <svg viewBox="0 0 40 16" className="w-9" aria-hidden>
        <line x1="2" y1="8" x2="38" y2="8" stroke="currentColor" strokeWidth={thick ? 4 : 2} strokeDasharray={dash} strokeLinecap="round" />
      </svg>
    )
  }
  if (id.startsWith("arrow")) {
    const rotation = id.endsWith("left") ? 180 : id.endsWith("up") ? -90 : id.endsWith("down") ? 90 : 0
    return (
      <svg viewBox="0 0 40 16" className="w-9" style={{ transform: `rotate(${rotation}deg)` }} aria-hidden>
        <path d="M2 8 H28 L22 3 M28 8 L22 13" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>
    )
  }
  const clip =
    id === "circle" ? "circle(50%)" :
    id === "triangle" ? "polygon(50% 8%, 92% 88%, 8% 88%)" :
    id === "triangle-down" ? "polygon(8% 12%, 92% 12%, 50% 92%)" :
    id === "diamond" || id === "decision" ? "polygon(50% 0, 100% 50%, 50% 100%, 0 50%)" :
    id === "pentagon" ? "polygon(50% 0, 100% 38%, 82% 100%, 18% 100%, 0 38%)" :
    id === "hexagon" ? "polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)" :
    id === "heptagon" ? "polygon(50% 0, 90% 20%, 100% 60%, 75% 100%, 25% 100%, 0 60%, 10% 20%)" :
    id === "octagon" ? "polygon(30% 0, 70% 0, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0 70%, 0 30%)" :
    id === "star-4" ? "polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%)" :
    id === "star-6" ? "polygon(50% 0, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)" :
    id.startsWith("star") ? "polygon(50% 0, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)" :
    id === "pill" ? undefined :
    id === "rounded" ? undefined :
    id === "cloud" ? undefined :
    id.startsWith("bubble") || id === "thought" ? undefined :
    undefined
  if (id === "cloud") {
    return (
      <svg viewBox="0 0 64 40" className="w-9" aria-hidden>
        <path fill="currentColor" d="M18 34h28a12 12 0 0 0 2-24 14 14 0 0 0-26-4A10 10 0 0 0 18 34z" />
      </svg>
    )
  }
  if (id === "pill" || id === "rounded") {
    return <span className={cn("block bg-foreground", id === "pill" ? "h-4 w-8 rounded-full" : "size-7 rounded-md")} />
  }
  if (id.startsWith("bubble") || id === "thought") {
    return <span className="block size-6 rounded-md bg-foreground" style={{ borderRadius: id === "bubble" ? 4 : 999 }} />
  }
  return <span className="block size-7 bg-foreground" style={{ clipPath: clip, borderRadius: id === "process" ? 2 : 0 }} />
}

function TemplatesPanel({
  query,
  setQuery,
  onInsert,
  onReplace,
}: {
  query: string
  setQuery: (value: string) => void
  onInsert: (template: StudioTemplate) => void
  onReplace: (template: StudioTemplate) => void
}) {
  const [category, setCategory] = useState("All")
  const needle = query.trim().toLowerCase()
  const items = STUDIO_TEMPLATES.filter((item) => {
    const matchesCategory = category === "All" || item.category === category
    const matchesQuery = item.name.toLowerCase().includes(needle) || item.category.toLowerCase().includes(needle)
    return matchesCategory && matchesQuery
  })
  return (
    <div className="space-y-3">
      <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search templates" aria-label="Search templates" />
      <div className="flex flex-wrap gap-1">
        {["All", ...TEMPLATE_CATEGORIES].map((item) => (
          <button key={item} type="button" className={cn("rounded-full border px-2 py-1 text-[11px]", category === item && "bg-accent")} onClick={() => setCategory(item)}>
            {item}
          </button>
        ))}
      </div>
      {items.map((item) => (
        <article key={item.id} className="overflow-hidden rounded-lg border">
          <div className="h-24 p-3" style={{ background: item.background }}>
            <div className="h-2 w-16 rounded" style={{ background: item.accent }} />
            <p className="mt-3 text-sm font-semibold" style={{ color: item.accent }}>{item.name}</p>
          </div>
          <div className="space-y-2 p-2">
            <p className="text-xs text-muted-foreground">{item.category}</p>
            <div className="grid grid-cols-2 gap-1">
              <Button size="sm" variant="outline" onClick={() => onInsert(item)}>Insert page</Button>
              <Button size="sm" onClick={() => onReplace(item)}>Replace page</Button>
            </div>
          </div>
        </article>
      ))}
      {items.length === 0 ? <p className="text-sm text-muted-foreground">No templates match that search.</p> : null}
    </div>
  )
}

function UploadsPanel({
  uploads,
  uploading,
  uploadError,
  onUpload,
  onAdd,
}: {
  uploads: { src: string }[]
  uploading: boolean
  uploadError: string | null
  onUpload: () => void
  onAdd: (element: StudioElement) => void
}) {
  const unique = uploads.filter((item, index) => uploads.findIndex((other) => other.src === item.src) === index)
  return (
    <div className="space-y-3">
      <Button className="w-full" onClick={onUpload} disabled={uploading}>
        {uploading ? "Uploading…" : "Upload images"}
      </Button>
      {uploadError ? <p className="text-sm text-destructive">{uploadError}</p> : null}
      {unique.length === 0 ? <p className="text-sm text-muted-foreground">Images you upload in this document appear here.</p> : null}
      <div className="grid grid-cols-2 gap-2">
        {unique.map((item) => (
          <button key={item.src} type="button" className="overflow-hidden rounded-lg border hover:ring-2 hover:ring-primary/40" onClick={() => onAdd(createImageElement(item.src, { x: 120, y: 180 }))}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.src} alt="" className="aspect-square w-full object-cover" />
          </button>
        ))}
      </div>
    </div>
  )
}

function BackgroundPanel({
  background,
  backgroundImage,
  recentColors,
  onPaint,
  onGradient,
  onFit,
  onPattern,
  onUpload,
  onReset,
  onAll,
}: {
  background: string
  backgroundImage?: string
  recentColors: string[]
  onPaint: (color: string) => void
  onGradient: (from: string, to: string) => void
  onFit: (fit: "fill" | "contain" | "cover") => void
  onPattern: (pattern: "dots" | "stripes" | "grid" | undefined) => void
  onUpload: () => void
  onReset: () => void
  onAll: () => void
}) {
  const [hex, setHex] = useState(background)
  const palettes = [
    { name: "School", colors: ["#1e3a8a", "#dbeafe", "#ffffff"] },
    { name: "Notice", colors: ["#fffbeb", "#d97706", "#9a3412"] },
    { name: "Certificate", colors: ["#fffdf8", "#d6b48a", "#78350f"] },
  ]
  return (
    <div className="space-y-4">
      <div>
        <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Solid colours</p>
        <div className="grid grid-cols-4 gap-2">
          {SWATCHES.map((color) => (
            <button key={color} type="button" aria-label={color} className={cn("h-10 rounded-md border", background.toLowerCase() === color && "ring-2 ring-primary")} style={{ background: color }} onClick={() => onPaint(color)} />
          ))}
        </div>
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Palettes</p>
        {palettes.map((palette) => (
          <div key={palette.name} className="mb-2 flex items-center gap-2">
            <span className="w-20 text-xs">{palette.name}</span>
            {palette.colors.map((color) => (
              <button key={color} type="button" aria-label={`${palette.name} ${color}`} className="size-6 rounded border" style={{ background: color }} onClick={() => onPaint(color)} />
            ))}
          </div>
        ))}
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Gradients</p>
        <div className="grid grid-cols-3 gap-2">
          <button type="button" className="h-10 rounded-md" style={{ background: "linear-gradient(160deg,#1d4ed8,#dbeafe)" }} aria-label="Blue gradient" onClick={() => onGradient("#1d4ed8", "#dbeafe")} />
          <button type="button" className="h-10 rounded-md" style={{ background: "linear-gradient(160deg,#f59e0b,#0f172a)" }} aria-label="Amber gradient" onClick={() => onGradient("#f59e0b", "#0f172a")} />
          <button type="button" className="h-10 rounded-md" style={{ background: "linear-gradient(160deg,#fdf2f8,#9d174d)" }} aria-label="Rose gradient" onClick={() => onGradient("#fdf2f8", "#9d174d")} />
        </div>
      </div>
      {recentColors.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {recentColors.map((color) => (
            <button key={color} type="button" aria-label={color} className="size-8 rounded-md border" style={{ background: color }} onClick={() => onPaint(color)} />
          ))}
        </div>
      ) : null}
      <label className="space-y-1 text-sm">
        Hex
        <Input value={hex} aria-label="Background hex" onChange={(event) => setHex(event.target.value)} onBlur={() => { if (/^#[0-9a-fA-F]{6}$/.test(hex)) onPaint(hex) }} />
      </label>
      <label className="flex items-center justify-between text-sm">
        Colour picker
        <Input type="color" aria-label="Custom background colour" value={/^#[0-9a-fA-F]{6}$/.test(background) ? background : "#ffffff"} onChange={(event) => onPaint(event.target.value)} className="h-9 w-14 p-1" />
      </label>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Patterns</p>
        <div className="grid grid-cols-3 gap-2">
          <Button variant="outline" onClick={() => onPattern("dots")}>Dots</Button>
          <Button variant="outline" onClick={() => onPattern("stripes")}>Stripes</Button>
          <Button variant="outline" onClick={() => onPattern("grid")}>Grid</Button>
        </div>
      </div>
      <Button variant="outline" className="w-full" onClick={onUpload}>{backgroundImage ? "Replace background image" : "Upload background image"}</Button>
      {backgroundImage ? (
        <div className="grid grid-cols-3 gap-2">
          <Button variant="outline" onClick={() => onFit("cover")}>Cover</Button>
          <Button variant="outline" onClick={() => onFit("contain")}>Contain</Button>
          <Button variant="outline" onClick={() => onFit("fill")}>Fill</Button>
        </div>
      ) : null}
      <Button variant="outline" className="w-full" onClick={onAll}>Apply colour to all pages</Button>
      <Button variant="outline" className="w-full" onClick={onReset}>Reset background</Button>
    </div>
  )
}

function ToolsPanel({
  canEditSelection,
  onDuplicate,
  onDelete,
}: {
  canEditSelection: boolean
  onDuplicate: () => void
  onDelete: () => void
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm text-muted-foreground">Undo, redo, zoom, fit, history and PDF export stay in the top bar.</p>
      <Button variant="outline" className="w-full" disabled={!canEditSelection} onClick={onDuplicate}>Duplicate selection</Button>
      <Button variant="outline" className="w-full" disabled={!canEditSelection} onClick={onDelete}>Delete selection</Button>
    </div>
  )
}
