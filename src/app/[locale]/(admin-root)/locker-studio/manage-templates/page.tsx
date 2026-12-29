"use client"

import { useMemo, useState } from "react"
import { Link2, Search, Upload } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PageHeader } from "@/components/dashboard/page-header"
import {
  useDeleteStudioTemplateMutation,
  useDuplicateStudioTemplateMutation,
  useListStudioTemplatesQuery,
  useUpdateStudioTemplateMutation,
  useUploadStudioImageMutation,
  type StudioTemplateRecord,
  type StudioTemplateStatus,
} from "@/store/api/studio/studioApi"
import { UploadTemplateDialog } from "../components/upload-template-dialog"
import { ImportCanvaDialog } from "../components/import-canva-dialog"

function apiErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: { message?: string } }).data
    if (typeof data?.message === "string") return data.message
  }
  return fallback
}

const STATUS_OPTIONS: StudioTemplateStatus[] = ["draft", "published", "archived"]

export default function ManageStudioTemplatesPage() {
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState<StudioTemplateStatus | "">("")
  const [editing, setEditing] = useState<StudioTemplateRecord | null>(null)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [category, setCategory] = useState("")
  const [tags, setTags] = useState("")
  const [editStatus, setEditStatus] = useState<StudioTemplateStatus>("draft")

  const { data, isLoading, isError, refetch } = useListStudioTemplatesQuery({
    q: query.trim() || undefined,
    status: status || undefined,
    manage: true,
  })
  const [updateTemplate, { isLoading: isUpdating }] = useUpdateStudioTemplateMutation()
  const [duplicateTemplate, { isLoading: isDuplicating }] = useDuplicateStudioTemplateMutation()
  const [deleteTemplate, { isLoading: isDeleting }] = useDeleteStudioTemplateMutation()
  const [uploadImage, { isLoading: isUploading }] = useUploadStudioImageMutation()
  const [thumbFile, setThumbFile] = useState<File | null>(null)
  const [coverFile, setCoverFile] = useState<File | null>(null)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [canvaOpen, setCanvaOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<StudioTemplateRecord | null>(null)

  const rows = useMemo(() => data?.data ?? [], [data?.data])
  const categories = useMemo(
    () => [...new Set(rows.map((row) => row.category).filter(Boolean))],
    [rows],
  )

  const openEdit = (row: StudioTemplateRecord) => {
    setEditing(row)
    setName(row.name)
    setDescription(row.description ?? "")
    setCategory(row.category)
    setTags((row.tags ?? []).join(", "))
    setEditStatus(row.status)
    setThumbFile(null)
    setCoverFile(null)
  }

  const saveMetadata = async () => {
    if (!editing) return
    try {
      let thumbnail_url: string | undefined
      let cover_url: string | undefined
      if (thumbFile) {
        const uploaded = await uploadImage(thumbFile).unwrap()
        thumbnail_url = uploaded.data.url
      }
      if (coverFile) {
        const uploaded = await uploadImage(coverFile).unwrap()
        cover_url = uploaded.data.url
      }
      await updateTemplate({
        id: editing.id,
        revision: editing.revision,
        name: name.trim(),
        description: description.trim(),
        category: category.trim() || "General",
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        status: editStatus,
        ...(thumbnail_url ? { thumbnail_url } : {}),
        ...(cover_url ? { cover_url } : {}),
      }).unwrap()
      toast.success("Template updated")
      setEditing(null)
      void refetch()
    } catch (error) {
      toast.error(apiErrorMessage(error, "Could not update template"))
    }
  }

  const setStatusQuick = async (row: StudioTemplateRecord, next: StudioTemplateStatus) => {
    try {
      await updateTemplate({
        id: row.id,
        revision: row.revision,
        status: next,
      }).unwrap()
      toast.success(next === "published" ? "Template published" : next === "archived" ? "Template archived" : "Template set to draft")
      void refetch()
    } catch (error) {
      toast.error(apiErrorMessage(error, "Could not change template status"))
    }
  }

  return (
    <div className="space-y-6 px-4 md:px-6">
      <PageHeader
        title="Manage Templates"
        subtitle="Upload an editable Locker Studio document, save it as a reusable template, preview it in the editor, then publish it to the Template Library."
      />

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
        <Select
          value={status || "all"}
          onValueChange={(value) => setStatus(value === "all" ? "" : (value as StudioTemplateStatus))}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            {STATUS_OPTIONS.map((item) => (
              <SelectItem key={item} value={item}>
                {item}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="button" onClick={() => setUploadOpen(true)}>
          <Upload className="size-4" />
          Upload template
        </Button>
        <Button type="button" variant="outline" onClick={() => setCanvaOpen(true)}>
          <Link2 className="size-4" />
          Import from Canva
        </Button>
      </div>

      <UploadTemplateDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onSaved={() => void refetch()}
      />
      <ImportCanvaDialog open={canvaOpen} onOpenChange={setCanvaOpen} />

      {isLoading ? <p className="text-sm text-muted-foreground">Loading templates…</p> : null}
      {isError ? <p className="text-sm text-destructive">Could not load templates.</p> : null}
      {!isLoading && !isError && rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No templates stored yet. Open a design and use Save as Template.
        </p>
      ) : null}

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="bg-muted/40 text-left">
            <tr>
              <th className="px-3 py-2 font-medium">Template</th>
              <th className="px-3 py-2 font-medium">Category</th>
              <th className="px-3 py-2 font-medium">Size</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium">Revision</th>
              <th className="px-3 py-2 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-t">
                <td className="px-3 py-3">
                  <div className="flex items-center gap-3">
                    <div
                      className="size-12 shrink-0 rounded border bg-muted bg-cover bg-center"
                      style={{
                        backgroundImage: row.thumbnail_url ? `url(${row.thumbnail_url})` : undefined,
                      }}
                    />
                    <div>
                      <p className="font-medium">{row.name}</p>
                      <p className="line-clamp-1 text-xs text-muted-foreground">
                        {row.description || "No description"}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3">{row.category}</td>
                <td className="px-3 py-3">
                  {row.width}×{row.height}
                </td>
                <td className="px-3 py-3 capitalize">{row.status}</td>
                <td className="px-3 py-3">{row.revision}</td>
                <td className="px-3 py-3">
                  <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" variant="outline" onClick={() => openEdit(row)}>
                      Edit
                    </Button>
                    {row.status !== "published" ? (
                      <Button
                        type="button"
                        size="sm"
                        disabled={isUpdating}
                        onClick={() => void setStatusQuick(row, "published")}
                      >
                        Publish
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isUpdating}
                        onClick={() => void setStatusQuick(row, "draft")}
                      >
                        Unpublish
                      </Button>
                    )}
                    {row.status !== "archived" ? (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isUpdating}
                        onClick={() => void setStatusQuick(row, "archived")}
                      >
                        Archive
                      </Button>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={isDuplicating}
                      onClick={() => {
                        void duplicateTemplate(row.id)
                          .unwrap()
                          .then(() => {
                            toast.success("Template duplicated as draft")
                            void refetch()
                          })
                          .catch((error: unknown) =>
                            toast.error(apiErrorMessage(error, "Could not duplicate template")),
                          )
                      }}
                    >
                      Duplicate
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="destructive"
                      disabled={isDeleting}
                      onClick={() => setDeleteTarget(row)}
                    >
                      Delete
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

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
                if (!deleteTarget) return
                void deleteTemplate(deleteTarget.id)
                  .unwrap()
                  .then(() => {
                    toast.success("Template deleted")
                    setDeleteTarget(null)
                    void refetch()
                  })
                  .catch((error: unknown) =>
                    toast.error(apiErrorMessage(error, "Could not delete template")),
                  )
              }}
            >
              {isDeleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {categories.length ? (
        <p className="text-xs text-muted-foreground">Categories in use: {categories.join(", ")}</p>
      ) : null}

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit template metadata</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="template-name">Name</Label>
              <Input id="template-name" value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="template-description">Description</Label>
              <Textarea
                id="template-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="template-category">Category</Label>
              <Input
                id="template-category"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="template-tags">Tags (comma separated)</Label>
              <Input id="template-tags" value={tags} onChange={(event) => setTags(event.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select value={editStatus} onValueChange={(value) => setEditStatus(value as StudioTemplateStatus)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((item) => (
                    <SelectItem key={item} value={item}>
                      {item}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="edit-template-thumb">Thumbnail</Label>
                <Input
                  id="edit-template-thumb"
                  type="file"
                  accept="image/*"
                  onChange={(event) => setThumbFile(event.target.files?.[0] ?? null)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="edit-template-cover">Cover image</Label>
                <Input
                  id="edit-template-cover"
                  type="file"
                  accept="image/*"
                  onChange={(event) => setCoverFile(event.target.files?.[0] ?? null)}
                />
              </div>
            </div>
            {editing ? (
              <p className="text-xs text-muted-foreground">
                Canvas {editing.width}×{editing.height}. Design data is unchanged by metadata edits.
              </p>
            ) : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isUpdating || isUploading || !name.trim()}
              onClick={() => void saveMetadata()}
            >
              {isUpdating || isUploading ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
