"use client"

import { useEffect, useMemo, useState } from "react"
import {
  Box,
  ChartColumn,
  ChevronLeft,
  Clapperboard,
  Frame,
  Grid3x3,
  Image as ImageIcon,
  ImagePlus,
  LayoutTemplate,
  Music,
  PaintBucket,
  Shapes,
  Sheet,
  Sparkles,
  Table,
  Trash2,
  Type,
  Video,
  Wand2,
  Wrench,
  X,
  FormInput,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import {
  useDeleteStudioAssetMutation,
  useListStudioAssetsQuery,
  type StudioAssetRecord,
} from "@/store/api/studio/studioApi"
import { createImageElement, createTextElement, fitImageOnPage, type StudioElement } from "../lib/document"
import { STUDIO_FONTS } from "../lib/fonts"
import { createFrameElement, createGridFrames, FRAME_DRAG_TYPE, FRAME_PRESETS, GRID_PRESETS } from "../lib/frames"
import {
  BROWSE_CATEGORIES,
  catalogItemById,
  filterCatalog,
  groupShapeItems,
  readRecentElementIds,
  readRecentPhotos,
  recommendedItems,
  rememberRecentElement,
  rememberRecentPhoto,
  type BrowseCategoryId,
  type CatalogItem,
  type RecentPhoto,
} from "../lib/element-categories"
import { STUDIO_TEMPLATES, TEMPLATE_CATEGORIES, type StudioTemplate } from "../lib/templates"
import { StudioIconButton } from "./studio-icon-button"

export type StudioPanel = "templates" | "elements" | "frames" | "text" | "uploads" | "background" | "tools" | null

const SWATCHES = ["#ffffff", "#f8fafc", "#fef3c7", "#dbeafe", "#dcfce7", "#fee2e2", "#1e3a8a", "#111827"]

const NAV = [
  { id: "templates" as const, label: "Templates", icon: LayoutTemplate },
  { id: "elements" as const, label: "Elements", icon: Shapes },
  { id: "frames" as const, label: "Frames", icon: Frame },
  { id: "text" as const, label: "Text", icon: Type },
  { id: "uploads" as const, label: "Uploads", icon: ImagePlus },
  { id: "background" as const, label: "Background", icon: PaintBucket },
  { id: "tools" as const, label: "Tools", icon: Wrench },
]

export function StudioTools({
  onAdd,
  onAddMany,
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
  pageWidth,
  pageHeight,
  uploading,
  uploadError,
  onDuplicate,
  onDelete,
  canEditSelection,
}: {
  onAdd: (element: StudioElement) => void
  onAddMany?: (elements: StudioElement[]) => void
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
  pageWidth: number
  pageHeight: number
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
      <nav aria-label="Design tools" className="flex w-14 shrink-0 flex-col items-center gap-1 border-r border-border/70 bg-background py-2">
        {NAV.map((item) => {
          const Icon = item.icon
          return (
            <StudioIconButton
              key={item.id}
              label={item.label}
              side="right"
              variant="ghost"
              className={cn("size-10", panel === item.id && "bg-accent text-accent-foreground")}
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
          className="flex h-full w-[min(320px,calc(100dvw-4.5rem))] max-w-[min(320px,70dvw)] flex-col border-r bg-background shadow-sm max-md:absolute max-md:left-14 max-md:top-0 max-md:z-20 md:w-[300px] md:max-w-[300px] xl:w-[320px] xl:max-w-[320px]"
        >
          <header className="flex items-center justify-between border-b px-3 py-2">
            <h2 className="text-sm font-semibold">{title}</h2>
            <StudioIconButton label="Close panel" side="bottom" onClick={() => setPanel(null)}>
              <X className="size-4" />
            </StudioIconButton>
          </header>
          <div className="editor-scrollbar-hidden min-h-0 flex-1 overflow-y-auto p-3">
            {panel === "text" ? <TextPanel query={query} setQuery={setQuery} onAdd={onAdd} /> : null}
            {panel === "elements" ? (
              <ElementsPanel
                query={query}
                setQuery={setQuery}
                pageWidth={pageWidth}
                pageHeight={pageHeight}
                onAdd={onAdd}
                onAddMany={onAddMany}
              />
            ) : null}
            {panel === "frames" ? <FramesPanel query={query} setQuery={setQuery} onAdd={onAdd} onAddMany={onAddMany} /> : null}
            {panel === "templates" ? <TemplatesPanel query={query} setQuery={setQuery} onInsert={onInsertTemplate} onReplace={onReplaceTemplate} /> : null}
            {panel === "uploads" ? (
              <UploadsPanel
                pageWidth={pageWidth}
                pageHeight={pageHeight}
                uploading={uploading}
                uploadError={uploadError}
                onUpload={onUpload}
                onAdd={onAdd}
              />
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

function FrameThumb({ frame, width, height }: { frame: string; width: number; height: number }) {
  const ratio = width / height
  const box = ratio >= 1 ? { w: 36, h: 36 / ratio } : { w: 36 * ratio, h: 36 }
  const style = { width: box.w, height: box.h }
  if (frame === "circle" || frame === "ellipse") return <span className="border-2 border-slate-500 bg-slate-200" style={{ ...style, borderRadius: "50%" }} />
  if (frame === "rounded") return <span className="rounded-md border-2 border-slate-500 bg-slate-200" style={style} />
  if (frame === "triangle") return <span className="bg-slate-300" style={{ ...style, clipPath: "polygon(50% 0,100% 100%,0 100%)" }} />
  if (frame === "star") return <span className="bg-slate-300" style={{ ...style, clipPath: "polygon(50% 0%,61% 35%,98% 35%,68% 57%,79% 91%,50% 70%,21% 91%,32% 57%,2% 35%,39% 35%)" }} />
  if (frame === "hexagon") return <span className="bg-slate-300" style={{ ...style, clipPath: "polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)" }} />
  return <span className="border-2 border-slate-500 bg-slate-200" style={style} />
}

function FramesPanel({
  query,
  setQuery,
  onAdd,
  onAddMany,
}: {
  query: string
  setQuery: (value: string) => void
  onAdd: (element: StudioElement) => void
  onAddMany?: (elements: StudioElement[]) => void
}) {
  const needle = query.trim().toLowerCase()
  const frames = FRAME_PRESETS.filter((item) => item.label.toLowerCase().includes(needle))
  const grids = GRID_PRESETS.filter((item) => item.label.toLowerCase().includes(needle))
  return (
    <div className="space-y-4">
      <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search frames and grids" aria-label="Search frames and grids" />
      <div>
        <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Frames</p>
        <div className="grid grid-cols-2 gap-2">
          {frames.map((item) => (
            <button
              key={item.id}
              type="button"
              className="flex flex-col items-center gap-1 rounded-lg border p-2 hover:bg-muted"
              onClick={() => onAdd(createFrameElement(item, { x: 80, y: 80 }))}
            >
              <span className="flex h-12 items-center justify-center">
                <FrameThumb frame={item.frame} width={item.width} height={item.height} />
              </span>
              <span className="text-xs font-medium">{item.label}</span>
              <span className="text-[11px] text-muted-foreground">{item.width} × {item.height}</span>
            </button>
          ))}
        </div>
        {frames.length === 0 ? <p className="text-sm text-muted-foreground">No frames match that search.</p> : null}
      </div>
      <div>
        <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Grids</p>
        <div className="space-y-2">
          {grids.map((item) => (
            <button
              key={item.id}
              type="button"
              className="flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left hover:bg-muted"
              onClick={() => {
                const framesToAdd = createGridFrames(item)
                if (onAddMany) onAddMany(framesToAdd)
                else framesToAdd.forEach((frame) => onAdd(frame))
              }}
            >
              <span className="text-sm">{item.label}</span>
              <span className="text-xs text-muted-foreground">{item.cells.length} frames</span>
            </button>
          ))}
        </div>
        {grids.length === 0 ? <p className="text-sm text-muted-foreground">No grids match that search.</p> : null}
      </div>
    </div>
  )
}

const BROWSE_ICONS: Record<BrowseCategoryId, typeof Shapes> = {
  shapes: Shapes,
  graphics: Sparkles,
  animations: Clapperboard,
  photos: ImageIcon,
  videos: Video,
  audio: Music,
  charts: ChartColumn,
  forms: FormInput,
  sheets: Sheet,
  tables: Table,
  frames: Frame,
  grids: Grid3x3,
  mockups: Wand2,
  "3d": Box,
}

function CatalogPreview({ item }: { item: CatalogItem }) {
  if (item.kind === "frame" && item.frameId) {
    const frame = FRAME_PRESETS.find((entry) => entry.id === item.frameId)
    if (frame) return <FrameThumb frame={frame.frame} width={frame.width} height={frame.height} />
  }
  if (item.kind === "grid") {
    return (
      <span className="grid size-8 grid-cols-2 gap-0.5" aria-hidden>
        <span className="rounded-[2px] bg-slate-300" />
        <span className="rounded-[2px] bg-slate-300" />
        <span className="rounded-[2px] bg-slate-300" />
        <span className="rounded-[2px] bg-slate-300" />
      </span>
    )
  }
  return <ShapeGlyph id={item.id} />
}

function CatalogButton({ item, onInsert }: { item: CatalogItem; onInsert: (item: CatalogItem) => void }) {
  return (
    <button
      type="button"
      aria-label={item.label}
      title={item.label}
      className="flex aspect-square items-center justify-center rounded-lg border hover:bg-muted"
      onClick={() => onInsert(item)}
    >
      <CatalogPreview item={item} />
    </button>
  )
}

function ElementsPanel({
  query,
  setQuery,
  pageWidth,
  pageHeight,
  onAdd,
  onAddMany,
}: {
  query: string
  setQuery: (value: string) => void
  pageWidth: number
  pageHeight: number
  onAdd: (element: StudioElement) => void
  onAddMany?: (elements: StudioElement[]) => void
}) {
  const [view, setView] = useState<"home" | "recent" | "recommended" | BrowseCategoryId>("home")
  const [recentIds, setRecentIds] = useState<string[]>([])
  const [recentPhotos, setRecentPhotos] = useState<RecentPhoto[]>([])
  const photosOpen = view === "photos" || (view === "home" && query.trim().length > 0)
  const { data: photoData, isLoading: photosLoading, isError: photosError } = useListStudioAssetsQuery(
    photosOpen ? { q: query.trim() || undefined, limit: 24 } : undefined,
    { skip: !photosOpen },
  )
  const photos = photoData?.data.items ?? []

  useEffect(() => {
    setRecentIds(readRecentElementIds())
    setRecentPhotos(readRecentPhotos())
  }, [])

  const remember = (id: string) => setRecentIds((current) => rememberRecentElement(id, current))

  const insertItem = (item: CatalogItem) => {
    if (item.kind === "shape" && item.shape) onAdd(item.shape.element())
    else if (item.kind === "frame" && item.frameId) {
      const frame = FRAME_PRESETS.find((entry) => entry.id === item.frameId)
      if (frame) onAdd(createFrameElement(frame, { x: 80, y: 80 }))
    } else if (item.kind === "grid" && item.gridId) {
      const grid = GRID_PRESETS.find((entry) => entry.id === item.gridId)
      if (grid) {
        const frames = createGridFrames(grid)
        if (onAddMany) onAddMany(frames)
        else frames.forEach((frame) => onAdd(frame))
      }
    }
    remember(item.id)
  }

  const insertPhoto = async (asset: StudioAssetRecord) => {
    const size = await readImageSize(asset.url)
    const placed = fitImageOnPage(size.width, size.height, pageWidth, pageHeight)
    onAdd(createImageElement(asset.url, { ...placed, lockRatio: true, name: asset.filename }))
    setRecentPhotos((current) => rememberRecentPhoto({ id: String(asset.id), label: asset.filename, url: asset.url }, current))
  }

  const recentItems = recentIds.map((id) => catalogItemById(id)).filter((item): item is CatalogItem => Boolean(item))
  const recommended = recommendedItems()
  const searching = query.trim().length > 0
  const searchItems = useMemo(() => (searching ? filterCatalog(view === "home" || view === "recent" || view === "recommended" ? "all" : view, query) : []), [query, searching, view])
  const category = BROWSE_CATEGORIES.find((item) => item.id === view)
  const categoryItems = category && category.id !== "photos" ? filterCatalog(category.id, query) : []
  const shapeGroups = category?.id === "shapes" ? groupShapeItems(categoryItems) : []

  return (
    <div className="space-y-4">
      {view !== "home" ? (
        <div className="flex items-center gap-1">
          <StudioIconButton label="Back to elements" side="bottom" onClick={() => setView("home")}>
            <ChevronLeft className="size-4" />
          </StudioIconButton>
          <h3 className="text-sm font-semibold">{view === "recent" ? "Recently used" : view === "recommended" ? "Recommended for you" : category?.label}</h3>
        </div>
      ) : null}
      <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search elements" aria-label="Search elements" />

      {view === "home" && !searching ? (
        <>
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Recently used</h3>
              {recentItems.length + recentPhotos.length > 0 ? <button type="button" className="text-xs text-muted-foreground hover:text-foreground" onClick={() => setView("recent")}>See all</button> : null}
            </div>
            {recentItems.length + recentPhotos.length === 0 ? <p className="text-sm text-muted-foreground">Elements you insert will appear here.</p> : (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {recentPhotos.slice(0, 3).map((photo) => (
                  <button key={photo.id} type="button" aria-label={photo.label} title={photo.label} className="size-14 shrink-0 overflow-hidden rounded-lg border hover:ring-2 hover:ring-primary/40" onClick={() => void insertPhoto({ id: Number(photo.id), filename: photo.label, url: photo.url, key: "", mime_type: "", file_size: 0, created_at: "" })}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.url} alt="" className="size-full object-cover" />
                  </button>
                ))}
                {recentItems.slice(0, 6).map((item) => (
                  <div key={item.id} className="w-14 shrink-0">
                    <CatalogButton item={item} onInsert={insertItem} />
                  </div>
                ))}
              </div>
            )}
          </section>
          <section className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Recommended for you</h3>
              <button type="button" className="text-xs text-muted-foreground hover:text-foreground" onClick={() => setView("recommended")}>See all</button>
            </div>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {recommended.slice(0, 6).map((item) => (
                <div key={item.id} className="w-14 shrink-0">
                  <CatalogButton item={item} onInsert={insertItem} />
                </div>
              ))}
            </div>
          </section>
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Browse categories</h3>
            <div className="grid grid-cols-2 gap-2 min-[280px]:grid-cols-3">
              {BROWSE_CATEGORIES.map((item) => {
                const Icon = BROWSE_ICONS[item.id]
                return (
                  <button
                    key={item.id}
                    type="button"
                    className="flex min-h-[84px] flex-col items-center justify-center gap-2 rounded-xl border px-2 py-3 text-center hover:bg-muted"
                    onClick={() => setView(item.id)}
                  >
                    <Icon className="size-5 text-muted-foreground" aria-hidden />
                    <span className="text-[11px] font-medium leading-tight">{item.label}</span>
                  </button>
                )
              })}
            </div>
          </section>
        </>
      ) : null}

      {view === "home" && searching ? (
        <div className="space-y-3">
          {searchItems.length > 0 ? (
            <div className="grid grid-cols-4 gap-2">
              {searchItems.map((item) => <CatalogButton key={item.id} item={item} onInsert={insertItem} />)}
            </div>
          ) : null}
          {photos.length > 0 ? (
            <div className="grid grid-cols-3 gap-2">
              {photos.map((asset) => (
                <button key={asset.id} type="button" aria-label={asset.filename} title={asset.filename} className="overflow-hidden rounded-lg border hover:ring-2 hover:ring-primary/40" onClick={() => void insertPhoto(asset)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={asset.url} alt="" className="aspect-square w-full object-cover" />
                </button>
              ))}
            </div>
          ) : null}
          {searchItems.length === 0 && photos.length === 0 && !photosLoading ? <p className="text-sm text-muted-foreground">No elements match that search.</p> : null}
        </div>
      ) : null}

      {view === "recent" ? (
        recentItems.length + recentPhotos.length === 0 ? <p className="text-sm text-muted-foreground">No recently used elements yet.</p> : (
          <div className="grid grid-cols-4 gap-2">
            {recentPhotos.filter((photo) => !searching || photo.label.toLowerCase().includes(query.trim().toLowerCase())).map((photo) => (
              <button key={photo.id} type="button" aria-label={photo.label} title={photo.label} className="aspect-square overflow-hidden rounded-lg border hover:ring-2 hover:ring-primary/40" onClick={() => void insertPhoto({ id: Number(photo.id), filename: photo.label, url: photo.url, key: "", mime_type: "", file_size: 0, created_at: "" })}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo.url} alt="" className="size-full object-cover" />
              </button>
            ))}
            {recentItems.filter((item) => !searching || item.label.toLowerCase().includes(query.trim().toLowerCase())).map((item) => (
              <CatalogButton key={item.id} item={item} onInsert={insertItem} />
            ))}
          </div>
        )
      ) : null}

      {view === "recommended" ? (
        <div className="grid grid-cols-4 gap-2">
          {recommended.filter((item) => !searching || item.label.toLowerCase().includes(query.trim().toLowerCase())).map((item) => (
            <CatalogButton key={item.id} item={item} onInsert={insertItem} />
          ))}
        </div>
      ) : null}

      {category && category.id !== "photos" && category.id !== "shapes" ? (
        categoryItems.length === 0 ? <p className="text-sm text-muted-foreground">{searching ? "No elements match that search." : category.empty}</p> : category.id === "frames" ? (
          <div className="grid grid-cols-2 gap-2">
            {categoryItems.map((item) => {
              const frame = item.frameId ? FRAME_PRESETS.find((entry) => entry.id === item.frameId) : null
              return (
                <button key={item.id} type="button" aria-label={item.label} title={item.label} className="flex flex-col items-center gap-1 rounded-lg border p-2 hover:bg-muted" onClick={() => insertItem(item)}>
                  <CatalogPreview item={item} />
                  <span className="text-xs font-medium">{item.label}</span>
                  {frame ? <span className="text-[11px] text-muted-foreground">{frame.width} × {frame.height}</span> : null}
                </button>
              )
            })}
          </div>
        ) : category.id === "grids" ? (
          <div className="space-y-2">
            {categoryItems.map((item) => (
              <button key={item.id} type="button" className="flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left hover:bg-muted" onClick={() => insertItem(item)}>
                <span className="text-sm">{item.label}</span>
                <span className="text-xs text-muted-foreground">{GRID_PRESETS.find((grid) => grid.id === item.gridId)?.cells.length ?? 0} frames</span>
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2">
            {categoryItems.map((item) => <CatalogButton key={item.id} item={item} onInsert={insertItem} />)}
          </div>
        )
      ) : null}

      {category?.id === "shapes" ? (
        shapeGroups.length === 0 ? <p className="text-sm text-muted-foreground">{searching ? "No elements match that search." : category.empty}</p> : shapeGroups.map((group) => (
          <div key={group.id}>
            <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">{group.label}</p>
            <div className="grid grid-cols-4 gap-2">
              {group.items.map((item) => <CatalogButton key={item.id} item={item} onInsert={insertItem} />)}
            </div>
          </div>
        ))
      ) : null}

      {category?.id === "photos" ? (
        photosError ? <p className="text-sm text-destructive">Could not load photos.</p> :
        photosLoading ? <p className="text-sm text-muted-foreground">Loading photos…</p> :
        photos.length === 0 ? <p className="text-sm text-muted-foreground">{category.empty}</p> : (
          <div className="grid grid-cols-3 gap-2">
            {photos.map((asset) => (
              <button key={asset.id} type="button" aria-label={asset.filename} title={asset.filename} className="overflow-hidden rounded-lg border hover:ring-2 hover:ring-primary/40" onClick={() => void insertPhoto(asset)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset.url} alt="" className="aspect-square w-full object-cover" />
              </button>
            ))}
          </div>
        )
      ) : null}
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

function readImageSize(src: string) {
  return new Promise<{ width: number; height: number }>((resolve) => {
    const image = new window.Image()
    image.onload = () => resolve({ width: image.naturalWidth || 280, height: image.naturalHeight || 180 })
    image.onerror = () => resolve({ width: 280, height: 180 })
    image.src = src
  })
}

function formatUploadDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ""
  return date.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
}

function UploadsPanel({
  pageWidth,
  pageHeight,
  uploading,
  uploadError,
  onUpload,
  onAdd,
}: {
  pageWidth: number
  pageHeight: number
  uploading: boolean
  uploadError: string | null
  onUpload: () => void
  onAdd: (element: StudioElement) => void
}) {
  const [query, setQuery] = useState("")
  const [search, setSearch] = useState("")
  const [recent, setRecent] = useState(false)
  const [page, setPage] = useState(1)
  const [items, setItems] = useState<StudioAssetRecord[]>([])
  const [broken, setBroken] = useState<Record<number, boolean>>({})
  const [actionError, setActionError] = useState<string | null>(null)
  const [insertingId, setInsertingId] = useState<number | null>(null)
  const { data, isLoading, isFetching, isError, refetch } = useListStudioAssetsQuery({
    q: search || undefined,
    page,
    limit: 24,
    recent,
  })
  const [deleteAsset, { isLoading: deleting }] = useDeleteStudioAssetMutation()
  const total = data?.data.total ?? 0
  const hasMore = items.length < total

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(query.trim())
      setPage(1)
    }, 250)
    return () => window.clearTimeout(timer)
  }, [query])

  useEffect(() => {
    setPage(1)
  }, [recent])

  useEffect(() => {
    if (!uploading) {
      setPage(1)
      void refetch()
    }
  }, [uploading, refetch])

  useEffect(() => {
    const next = data?.data.items ?? []
    setItems((current) => (page === 1 ? next : [...current.filter((item) => !next.some((row) => row.id === item.id)), ...next]))
  }, [data, page])

  const insertAsset = async (asset: StudioAssetRecord) => {
    setActionError(null)
    setInsertingId(asset.id)
    const size = await readImageSize(asset.url)
    const placed = fitImageOnPage(size.width, size.height, pageWidth, pageHeight)
    onAdd(createImageElement(asset.url, { ...placed, lockRatio: true, name: asset.filename }))
    setInsertingId(null)
  }

  const removeAsset = async (asset: StudioAssetRecord) => {
    if (!window.confirm(`Delete “${asset.filename}” from your image library?`)) return
    setActionError(null)
    try {
      await deleteAsset(asset.id).unwrap()
      setItems((current) => current.filter((item) => item.id !== asset.id))
    } catch (error) {
      const message =
        error && typeof error === "object" && "data" in error && error.data && typeof error.data === "object" && "message" in error.data
          ? String((error.data as { message?: string }).message)
          : "Could not delete the image"
      setActionError(message)
    }
  }

  return (
    <div className="space-y-3">
      <Button className="w-full" onClick={onUpload} disabled={uploading}>
        {uploading ? "Uploading…" : "Upload images"}
      </Button>
      <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by filename" aria-label="Search images by filename" />
      <div className="flex gap-1">
        <Button size="sm" variant={recent ? "outline" : "default"} onClick={() => setRecent(false)}>All images</Button>
        <Button size="sm" variant={recent ? "default" : "outline"} onClick={() => setRecent(true)}>Recently uploaded</Button>
      </div>
      {uploadError ? <p className="text-sm text-destructive">{uploadError}</p> : null}
      {actionError ? <p className="text-sm text-destructive">{actionError}</p> : null}
      {isError ? (
        <div className="space-y-2">
          <p className="text-sm text-destructive">Could not load your image library.</p>
          <Button size="sm" variant="outline" onClick={() => void refetch()}>Try again</Button>
        </div>
      ) : null}
      {isLoading ? <p className="text-sm text-muted-foreground">Loading images…</p> : null}
      {!isLoading && !isError && items.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {search || recent ? "No images match that search." : "You have not uploaded any images yet. Upload an image to reuse it in any design."}
        </p>
      ) : null}
      <div className="grid grid-cols-2 gap-2">
        {items.map((item) => (
          <article key={item.id} className="overflow-hidden rounded-lg border">
            <button
              type="button"
              className="block w-full hover:ring-2 hover:ring-primary/40"
              disabled={insertingId === item.id}
              draggable={!broken[item.id]}
              onDragStart={(event) => {
                event.dataTransfer.setData(FRAME_DRAG_TYPE, item.url)
                event.dataTransfer.setData("text/plain", item.url)
                event.dataTransfer.effectAllowed = "copy"
              }}
              onClick={() => void insertAsset(item)}
            >
              {broken[item.id] ? (
                <div className="flex aspect-square items-center justify-center bg-muted px-2 text-center text-xs text-muted-foreground">Image unavailable</div>
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.url}
                  alt={item.filename}
                  className="aspect-square w-full object-cover"
                  onError={() => setBroken((current) => ({ ...current, [item.id]: true }))}
                />
              )}
            </button>
            <div className="flex items-start gap-1 p-1.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium" title={item.filename}>{item.filename}</p>
                <p className="text-[11px] text-muted-foreground">{formatUploadDate(item.created_at)}</p>
              </div>
              <StudioIconButton label={`Delete ${item.filename}`} side="left" disabled={deleting} onClick={() => void removeAsset(item)}>
                <Trash2 className="size-3.5" />
              </StudioIconButton>
            </div>
          </article>
        ))}
      </div>
      {hasMore ? (
        <Button className="w-full" variant="outline" disabled={isFetching} onClick={() => setPage((current) => current + 1)}>
          {isFetching ? "Loading…" : "Load more"}
        </Button>
      ) : null}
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
