"use client"

import { useMemo, useState } from "react"
import { useRouter } from "@/i18n/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PageHeader } from "@/components/dashboard/page-header"
import { toast } from "sonner"
import { useCreateStudioDesignMutation, useSaveStudioDesignMutation } from "@/store/api/studio/studioApi"
import { addElement, createDocument, createId, createImageElement, STUDIO_SCHEMA_VERSION } from "../lib/document"
import { SHAPE_LIBRARY } from "../lib/shape-library"

const FRAME_IDS = new Set(["frame", "round-frame"])

const GRID_PRESETS = [
  {
    id: "grid-2h",
    name: "Two side by side",
    cells: [
      { x: 64, y: 80, w: 300, h: 220 },
      { x: 396, y: 80, w: 300, h: 220 },
    ],
  },
  {
    id: "grid-2v",
    name: "Two stacked",
    cells: [
      { x: 120, y: 64, w: 520, h: 220 },
      { x: 120, y: 312, w: 520, h: 220 },
    ],
  },
  {
    id: "grid-4",
    name: "Four photo grid",
    cells: [
      { x: 64, y: 64, w: 300, h: 220 },
      { x: 396, y: 64, w: 300, h: 220 },
      { x: 64, y: 312, w: 300, h: 220 },
      { x: 396, y: 312, w: 300, h: 220 },
    ],
  },
]

function placeholderPng() {
  const canvas = document.createElement("canvas")
  canvas.width = 64
  canvas.height = 64
  const context = canvas.getContext("2d")
  if (!context) return ""
  context.fillStyle = "#e2e8f0"
  context.fillRect(0, 0, 64, 64)
  context.strokeStyle = "#94a3b8"
  context.strokeRect(8, 8, 48, 48)
  return canvas.toDataURL("image/png")
}

export default function StudioLayoutsPage() {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [createDesign, { isLoading: isCreating }] = useCreateStudioDesignMutation()
  const [saveDesign, { isLoading: isSaving }] = useSaveStudioDesignMutation()
  const busy = isCreating || isSaving
  const needle = query.trim().toLowerCase()

  const frames = useMemo(
    () =>
      SHAPE_LIBRARY.filter(
        (shape) =>
          (FRAME_IDS.has(shape.id) || shape.category === "Frames") &&
          (!needle || shape.label.toLowerCase().includes(needle)),
      ),
    [needle],
  )

  const grids = useMemo(
    () => GRID_PRESETS.filter((grid) => !needle || grid.name.toLowerCase().includes(needle)),
    [needle],
  )

  const openWithElements = async (name: string, build: () => ReturnType<typeof createDocument>) => {
    try {
      const created = await createDesign({ name }).unwrap()
      const document = build()
      document.id = `design-${created.data.id}`
      document.name = name
      await saveDesign({
        id: created.data.id,
        name,
        revision: created.data.revision,
        document: { ...document, schemaVersion: STUDIO_SCHEMA_VERSION },
      }).unwrap()
      router.push(`/locker-studio/${created.data.id}`)
    } catch {
      toast.error("Could not open this layout")
    }
  }

  return (
    <div className="space-y-6 px-4 md:px-6">
      <PageHeader
        title="Frames & Grids"
        subtitle="Insert photo frames and collage grids into a new design. Replace each placeholder image from the editor."
      />
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search frames and grids"
        aria-label="Search frames and grids"
        className="max-w-md"
      />

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Frames</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {frames.map((frame) => (
            <Button
              key={frame.id}
              type="button"
              variant="outline"
              className="h-auto justify-between px-4 py-3"
              disabled={busy}
              onClick={() =>
                void openWithElements(frame.label, () => {
                  let document = createDocument()
                  const page = document.pages[0]
                  document = addElement(document, page.id, frame.element())
                  return document
                })
              }
            >
              <span>{frame.label}</span>
              <span className="text-xs text-muted-foreground">Open</span>
            </Button>
          ))}
          {frames.length === 0 ? <p className="text-sm text-muted-foreground">No frames match that search.</p> : null}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Grids</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {grids.map((grid) => (
            <Button
              key={grid.id}
              type="button"
              variant="outline"
              className="h-auto justify-between px-4 py-3"
              disabled={busy}
              onClick={() =>
                void openWithElements(grid.name, () => {
                  let document = createDocument()
                  const page = document.pages[0]
                  const groupId = createId()
                  const src = placeholderPng()
                  grid.cells.forEach((cell, index) => {
                    document = addElement(
                      document,
                      page.id,
                      createImageElement(src, {
                        name: `${grid.name} ${index + 1}`,
                        x: cell.x,
                        y: cell.y,
                        width: cell.w,
                        height: cell.h,
                        frame: "rect",
                        fit: "cover",
                        groupId,
                      }),
                    )
                  })
                  return document
                })
              }
            >
              <span>{grid.name}</span>
              <span className="text-xs text-muted-foreground">{grid.cells.length} cells</span>
            </Button>
          ))}
          {grids.length === 0 ? <p className="text-sm text-muted-foreground">No grids match that search.</p> : null}
        </div>
      </section>
    </div>
  )
}
