"use client"

import { useMemo, useState } from "react"
import { useRouter } from "@/i18n/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PageHeader } from "@/components/dashboard/page-header"
import { toast } from "sonner"
import { useCreateStudioDesignMutation, useSaveStudioDesignMutation } from "@/store/api/studio/studioApi"
import { addElement, createDocument, STUDIO_SCHEMA_VERSION } from "../lib/document"
import { createFrameElement, createGridFrames, FRAME_PRESETS, GRID_PRESETS } from "../lib/frames"

export default function StudioLayoutsPage() {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [createDesign, { isLoading: isCreating }] = useCreateStudioDesignMutation()
  const [saveDesign, { isLoading: isSaving }] = useSaveStudioDesignMutation()
  const busy = isCreating || isSaving
  const needle = query.trim().toLowerCase()

  const frames = useMemo(
    () => FRAME_PRESETS.filter((frame) => !needle || frame.label.toLowerCase().includes(needle)),
    [needle],
  )

  const grids = useMemo(
    () => GRID_PRESETS.filter((grid) => !needle || grid.label.toLowerCase().includes(needle)),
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
        subtitle="Insert photo frames and collage grids into a new design. Drop an uploaded image onto each empty frame in the editor."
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
                  document = addElement(document, page.id, createFrameElement(frame, { x: 80, y: 80 }))
                  return document
                })
              }
            >
              <span>{frame.label}</span>
              <span className="text-xs text-muted-foreground">{frame.width} × {frame.height}</span>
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
                void openWithElements(grid.label, () => {
                  let document = createDocument()
                  const page = document.pages[0]
                  createGridFrames(grid).forEach((frame) => {
                    document = addElement(document, page.id, frame)
                  })
                  return document
                })
              }
            >
              <span>{grid.label}</span>
              <span className="text-xs text-muted-foreground">{grid.cells.length} frames</span>
            </Button>
          ))}
          {grids.length === 0 ? <p className="text-sm text-muted-foreground">No grids match that search.</p> : null}
        </div>
      </section>
    </div>
  )
}
