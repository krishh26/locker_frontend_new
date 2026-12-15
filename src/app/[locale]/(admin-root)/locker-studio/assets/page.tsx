"use client"

import { useMemo, useState } from "react"
import { useRouter } from "@/i18n/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PageHeader } from "@/components/dashboard/page-header"
import { toast } from "sonner"
import { useCreateStudioDesignMutation, useSaveStudioDesignMutation } from "@/store/api/studio/studioApi"
import { addElement, createDocument, STUDIO_SCHEMA_VERSION } from "../lib/document"
import { SHAPE_CATEGORIES, SHAPE_LIBRARY } from "../lib/shape-library"

export default function StudioAssetsPage() {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [createDesign, { isLoading: isCreating }] = useCreateStudioDesignMutation()
  const [saveDesign, { isLoading: isSaving }] = useSaveStudioDesignMutation()
  const busy = isCreating || isSaving
  const needle = query.trim().toLowerCase()

  const groups = useMemo(
    () =>
      SHAPE_CATEGORIES.map((category) => ({
        category,
        items: SHAPE_LIBRARY.filter(
          (shape) =>
            shape.category === category &&
            (!needle || shape.label.toLowerCase().includes(needle) || shape.category.toLowerCase().includes(needle)),
        ),
      })).filter((group) => group.items.length > 0),
    [needle],
  )

  const insertShape = async (shapeId: string) => {
    const shape = SHAPE_LIBRARY.find((item) => item.id === shapeId)
    if (!shape) return
    try {
      const created = await createDesign({ name: `${shape.label} sheet` }).unwrap()
      let document = createDocument()
      document = { ...document, name: `${shape.label} sheet`, id: `design-${created.data.id}` }
      const page = document.pages[0]
      document = addElement(document, page.id, shape.element())
      await saveDesign({
        id: created.data.id,
        name: document.name,
        revision: created.data.revision,
        document: { ...document, schemaVersion: STUDIO_SCHEMA_VERSION },
      }).unwrap()
      router.push(`/locker-studio/${created.data.id}`)
    } catch {
      toast.error("Could not add this element")
    }
  }

  return (
    <div className="space-y-6 px-4 md:px-6">
      <PageHeader
        title="Graphics & Elements"
        subtitle="Browse shapes, lines and decorative elements. Choosing one opens a new design with that element on the page."
      />
      <Input
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search elements"
        aria-label="Search elements"
        className="max-w-md"
      />
      {groups.length === 0 ? <p className="text-sm text-muted-foreground">No elements match that search.</p> : null}
      {groups.map((group) => (
        <section key={group.category} className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{group.category}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {group.items.map((shape) => (
              <Button
                key={shape.id}
                type="button"
                variant="outline"
                className="h-auto flex-col gap-2 py-4"
                disabled={busy}
                onClick={() => void insertShape(shape.id)}
              >
                <span className="text-sm font-medium">{shape.label}</span>
              </Button>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
