"use client"

import { useMemo, useState } from "react"
import { useRouter } from "@/i18n/navigation"
import { Link2, Search, Trash2, Upload } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { PageHeader } from "@/components/dashboard/page-header"
import { UploadTemplateDialog } from "../components/upload-template-dialog"
import { ImportCanvaDialog } from "../components/import-canva-dialog"
import {
  useCreateStudioDesignMutation,
  useDeleteStudioTemplateMutation,
  useListStudioTemplateCategoriesQuery,
  useListStudioTemplatesQuery,
  useSaveStudioDesignMutation,
  useUseStudioTemplateMutation,
} from "@/store/api/studio/studioApi"
import { createPage, STUDIO_SCHEMA_VERSION } from "../lib/document"
import { STUDIO_TEMPLATES, TEMPLATE_CATEGORIES } from "../lib/templates"

function apiErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: { message?: string } }).data
    if (typeof data?.message === "string") return data.message
  }
  return fallback
}

export default function StudioTemplateLibraryPage() {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<string | null>(null)
  const [previewId, setPreviewId] = useState<number | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [canvaOpen, setCanvaOpen] = useState(false)

  const { data, isLoading, isError, refetch } = useListStudioTemplatesQuery({
    q: query.trim() || undefined,
    category: category || undefined,
  })
  const { data: categoriesData } = useListStudioTemplateCategoriesQuery()
  const [createFromTemplate, { isLoading: isUsing }] = useUseStudioTemplateMutation()
  const [createDesign, { isLoading: isCreating }] = useCreateStudioDesignMutation()
  const [saveDesign, { isLoading: isSaving }] = useSaveStudioDesignMutation()
  const [deleteTemplate, { isLoading: isDeleting }] = useDeleteStudioTemplateMutation()
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string } | null>(null)
  const busy = isUsing || isCreating || isSaving || isDeleting

  const library = data?.data ?? []
  const categories = useMemo(
    () => [...new Set([...(categoriesData?.data ?? []), ...TEMPLATE_CATEGORIES])],
    [categoriesData?.data],
  )

  const starters = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return STUDIO_TEMPLATES.filter((template) => {
      if (category && template.category !== category) return false
      if (!needle) return true
      return (
        template.name.toLowerCase().includes(needle) ||
        template.category.toLowerCase().includes(needle)
      )
    })
  }, [category, query])

  const openLibraryTemplate = async (id: number) => {
    try {
      const created = await createFromTemplate({ id }).unwrap()
      router.push(`/locker-studio/${created.data.id}`)
    } catch (error) {
      toast.error(apiErrorMessage(error, "Could not open this template"))
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return
    try {
      await deleteTemplate(deleteTarget.id).unwrap()
      toast.success("Template deleted")
      if (previewId === deleteTarget.id) setPreviewId(null)
      setDeleteTarget(null)
      void refetch()
    } catch (error) {
      toast.error(apiErrorMessage(error, "Could not delete template"))
    }
  }

  const openStarter = async (templateId: string) => {
    const template = STUDIO_TEMPLATES.find((item) => item.id === templateId)
    if (!template) return
    try {
      const created = await createDesign({ name: template.name }).unwrap()
      const page = createPage(1, {
        name: template.name,
        width: template.width,
        height: template.height,
        background: template.background,
        elements: template.build(),
      })
      await saveDesign({
        id: created.data.id,
        name: template.name,
        revision: created.data.revision,
        document: {
          schemaVersion: STUDIO_SCHEMA_VERSION,
          id: `design-${created.data.id}`,
          name: template.name,
          pages: [page],
        },
      }).unwrap()
      router.push(`/locker-studio/${created.data.id}`)
    } catch (error) {
      toast.error(apiErrorMessage(error, "Could not open this template"))
    }
  }

  return (
    <div className="space-y-6 px-4 md:px-6">
      <PageHeader
        title="Template Library"
        subtitle="Browse published templates and start a new editable design. Your current work is never overwritten."
      />

      <UploadTemplateDialog open={uploadOpen} onOpenChange={setUploadOpen} />
      <ImportCanvaDialog open={canvaOpen} onOpenChange={setCanvaOpen} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search templates"
            className="pl-9"
          />
        </div>
        <Button type="button" variant="outline" onClick={() => setUploadOpen(true)}>
          <Upload className="size-4" />
          Upload template
        </Button>
        <Button type="button" variant="outline" onClick={() => setCanvaOpen(true)}>
          <Link2 className="size-4" />
          Import from Canva
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={category === null ? "secondary" : "outline"}
            onClick={() => setCategory(null)}
          >
            All
          </Button>
          {categories.map((item) => (
            <Button
              key={item}
              type="button"
              size="sm"
              variant={category === item ? "secondary" : "outline"}
              onClick={() => setCategory(item)}
            >
              {item}
            </Button>
          ))}
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Published templates
        </h2>
        {isLoading ? <p className="text-sm text-muted-foreground">Loading templates…</p> : null}
        {isError ? <p className="text-sm text-destructive">Could not load the template library.</p> : null}
        {!isLoading && !isError && library.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No published templates yet. Save a design as a template from the editor, then publish it in Manage Templates.
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {library.map((template) => (
            <article key={template.id} className="overflow-hidden rounded-lg border bg-card">
              <button
                type="button"
                className="block w-full text-left"
                onClick={() => setPreviewId(previewId === template.id ? null : template.id)}
              >
                <div
                  className="flex h-36 items-end bg-muted/40 bg-cover bg-center p-4"
                  style={{
                    backgroundColor: "#f8fafc",
                    backgroundImage: template.thumbnail_url || template.cover_url
                      ? `url(${template.thumbnail_url || template.cover_url})`
                      : undefined,
                  }}
                >
                  {!template.thumbnail_url && !template.cover_url ? (
                    <p className="text-sm font-semibold text-foreground/80">{template.name}</p>
                  ) : null}
                </div>
              </button>
              <div className="space-y-2 p-3">
                <div>
                  <p className="font-medium">{template.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {template.category} · {template.width}×{template.height}
                  </p>
                  {previewId === template.id && template.description ? (
                    <p className="mt-2 text-sm text-muted-foreground">{template.description}</p>
                  ) : null}
                </div>
                <div className="flex flex-wrap justify-end gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setPreviewId(previewId === template.id ? null : template.id)}
                  >
                    {previewId === template.id ? "Hide" : "Preview"}
                  </Button>
                  <Button size="sm" disabled={busy} onClick={() => void openLibraryTemplate(template.id)}>
                    Use template
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={busy}
                    onClick={() => setDeleteTarget({ id: template.id, name: template.name })}
                  >
                    <Trash2 className="size-3.5" />
                    Delete
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete template</AlertDialogTitle>
            <AlertDialogDescription>
              Delete template “{deleteTarget?.name}”? This cannot be undone. Designs already created
              from it are kept.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={(event) => {
                event.preventDefault()
                void handleDeleteConfirm()
              }}
            >
              {isDeleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">
          Starter layouts
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {starters.map((template) => (
            <article key={template.id} className="overflow-hidden rounded-lg border bg-card">
              <div className="h-28 p-4" style={{ background: template.background }}>
                <div className="h-2 w-16 rounded" style={{ background: template.accent }} />
                <p className="mt-4 text-sm font-semibold" style={{ color: template.accent }}>
                  {template.name}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 p-3">
                <p className="text-xs text-muted-foreground">
                  {template.width}×{template.height}
                </p>
                <Button size="sm" disabled={busy} onClick={() => void openStarter(template.id)}>
                  Use template
                </Button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  )
}
