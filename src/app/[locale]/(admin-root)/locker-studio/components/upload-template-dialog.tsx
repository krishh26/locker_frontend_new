"use client"

import { useMemo, useState } from "react"
import { Upload } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "@/i18n/navigation"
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
  useCreateStudioDesignMutation,
  useCreateStudioTemplateMutation,
  useUploadStudioImageMutation,
} from "@/store/api/studio/studioApi"
import { TEMPLATE_CATEGORIES } from "../lib/templates"
import {
  generateTemplateThumbnailDataUrl,
  importStudioTemplateFile,
  isImportError,
  MAX_IMPORT_BYTES,
  MAX_PPTX_BYTES,
  type StudioImportResult,
} from "../lib/import"

function apiErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: { message?: string } }).data
    if (typeof data?.message === "string") return data.message
  }
  return fallback
}

type Step = "source" | "preview"

export function UploadTemplateDialog({
  open,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSaved?: () => void
}) {
  const router = useRouter()
  const [step, setStep] = useState<Step>("source")
  const [file, setFile] = useState<File | null>(null)
  const [name, setName] = useState("")
  const [description, setDescription] = useState("")
  const [category, setCategory] = useState(TEMPLATE_CATEGORIES[0] ?? "General")
  const [tags, setTags] = useState("")
  const [publishNow, setPublishNow] = useState(false)
  const [progress, setProgress] = useState<string | null>(null)
  const [importResult, setImportResult] = useState<StudioImportResult | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [importDetails, setImportDetails] = useState<string[]>([])
  const [thumbFile, setThumbFile] = useState<File | null>(null)

  const [uploadImage, { isLoading: isUploading }] = useUploadStudioImageMutation()
  const [createTemplate, { isLoading: isCreatingTemplate }] = useCreateStudioTemplateMutation()
  const [createDesign, { isLoading: isCreatingDesign }] = useCreateStudioDesignMutation()

  const busy = isUploading || isCreatingTemplate || isCreatingDesign

  const reset = () => {
    setStep("source")
    setFile(null)
    setName("")
    setDescription("")
    setCategory(TEMPLATE_CATEGORIES[0] ?? "General")
    setTags("")
    setPublishNow(false)
    setProgress(null)
    setImportResult(null)
    setImportError(null)
    setImportDetails([])
    setThumbFile(null)
  }

  const close = (next: boolean) => {
    if (!next) reset()
    onOpenChange(next)
  }

  const summaryLines = useMemo(() => {
    if (!importResult) return []
    const s = importResult.summary
    return [
      `Format: ${
        s.format === "svg" ? "SVG (single image)" : s.format === "pptx" ? "PowerPoint PPTX" : "Locker Studio JSON"
      }`,
      `Canvas: ${s.width}×${s.height}`,
      `Pages: ${s.pageCount}`,
      `Objects: ${s.textCount} text, ${s.imageCount} image, ${s.shapeCount} shape`,
      ...s.warnings,
    ]
  }, [importResult])

  const runImport = async () => {
    if (!file) {
      toast.error("Choose a template file")
      return
    }
    setImportError(null)
    setImportDetails([])
    setProgress("Validating and parsing file…")
    try {
      const result = await importStudioTemplateFile(file, {
        preferredName: name.trim() || undefined,
      })
      if (isImportError(result)) {
        setImportError(result.message)
        setImportDetails(result.details ?? [])
        setProgress(null)
        return
      }
      setImportResult(result)
      if (!name.trim()) setName(result.document.name)
      setStep("preview")
      setProgress(null)
    } catch (error) {
      setProgress(null)
      setImportError(apiErrorMessage(error, "Import failed"))
    }
  }

  const saveDraft = async (openEditor: boolean) => {
    if (!importResult) return
    const templateName = name.trim()
    if (!templateName) {
      toast.error("Template name is required")
      return
    }
    setProgress("Saving draft template…")
    try {
      let thumbnail_url: string | undefined
      if (thumbFile) {
        setProgress("Uploading thumbnail…")
        const uploaded = await uploadImage(thumbFile).unwrap()
        thumbnail_url = uploaded.data.url
      }
      const thumbnail_data_url = thumbnail_url
        ? undefined
        : generateTemplateThumbnailDataUrl(importResult)

      const document = {
        ...importResult.document,
        name: templateName,
      }

      await createTemplate({
        name: templateName,
        description: description.trim(),
        category: category.trim() || "General",
        tags: tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        document,
        width: importResult.summary.width,
        height: importResult.summary.height,
        status: publishNow ? "published" : "draft",
        thumbnail_url: thumbnail_url ?? null,
        thumbnail_data_url,
      }).unwrap()

      if (openEditor) {
        setProgress("Opening editor for verification…")
        const design = await createDesign({
          name: templateName,
          document,
        }).unwrap()
        toast.success(publishNow ? "Template published and opened for verification" : "Draft template saved and opened for verification")
        close(false)
        onSaved?.()
        router.push(`/locker-studio/${design.data.id}`)
        return
      }

      toast.success(publishNow ? "Template published" : "Draft template saved")
      close(false)
      onSaved?.()
    } catch (error) {
      toast.error(apiErrorMessage(error, "Could not save template"))
    } finally {
      setProgress(null)
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Upload template</DialogTitle>
        </DialogHeader>

        {step === "source" ? (
          <div className="space-y-3">
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>
                Import editable <strong className="font-medium text-foreground">Locker Studio JSON</strong>{" "}
                (Konva schema: <code className="text-xs">schemaVersion</code> +{" "}
                <code className="text-xs">pages</code>). Claude-generated templates should follow{" "}
                <code className="text-xs">lib/import/docs/TEMPLATE_FORMAT.md</code>.
              </p>
              <p>
                SVG imports as one image only. PPTX slides convert to native pages with editable text,
                images, and supported shapes. Fabric.js JSON, PDF and flattened PNG/JPG are rejected —
                they are not separately editable objects.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="upload-template-file">Template file</Label>
              <Input
                id="upload-template-file"
                type="file"
                accept=".json,.svg,.pptx,application/json,image/svg+xml,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                onChange={(event) => {
                  const next = event.target.files?.[0] ?? null
                  setFile(next)
                  setImportError(null)
                  setImportDetails([])
                  if (next && !name.trim()) {
                    setName(next.name.replace(/\.(json|svg|pptx)$/i, ""))
                  }
                }}
              />
              <p className="text-xs text-muted-foreground">
                JSON/SVG max {Math.round(MAX_IMPORT_BYTES / (1024 * 1024))} MB. PPTX max{" "}
                {Math.round(MAX_PPTX_BYTES / (1024 * 1024))} MB.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="upload-template-name">Name</Label>
              <Input
                id="upload-template-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="upload-template-description">Description</Label>
              <Textarea
                id="upload-template-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                rows={3}
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="upload-template-category">Category</Label>
                <Input
                  id="upload-template-category"
                  list="upload-template-categories"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                />
                <datalist id="upload-template-categories">
                  {TEMPLATE_CATEGORIES.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="upload-template-tags">Tags</Label>
                <Input
                  id="upload-template-tags"
                  value={tags}
                  onChange={(event) => setTags(event.target.value)}
                  placeholder="comma separated"
                />
              </div>
            </div>
            {importError ? (
              <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
                <p className="font-medium text-destructive">{importError}</p>
                {importDetails.length ? (
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">
                    {importDetails.map((detail) => (
                      <li key={detail}>{detail}</li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
            {progress ? <p className="text-sm text-muted-foreground">{progress}</p> : null}
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-md border bg-muted/30 p-3 text-sm">
              <p className="font-medium">{importResult?.document.name}</p>
              <ul className="mt-2 space-y-1 text-muted-foreground">
                {summaryLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="upload-template-thumb">Preview thumbnail (optional)</Label>
              <Input
                id="upload-template-thumb"
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(event) => setThumbFile(event.target.files?.[0] ?? null)}
              />
              <p className="text-xs text-muted-foreground">
                If omitted, a simple summary thumbnail is generated. This is not a flattened copy of
                the design.
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={publishNow}
                onChange={(event) => setPublishNow(event.target.checked)}
              />
              Publish immediately after save
            </label>
            {progress ? <p className="text-sm text-muted-foreground">{progress}</p> : null}
          </div>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          {step === "preview" ? (
            <>
              <Button type="button" variant="outline" disabled={busy} onClick={() => setStep("source")}>
                Back
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={busy || !importResult}
                onClick={() => void saveDraft(false)}
              >
                Save draft
              </Button>
              <Button
                type="button"
                disabled={busy || !importResult}
                onClick={() => void saveDraft(true)}
              >
                Save & open editor
              </Button>
            </>
          ) : (
            <>
              <Button type="button" variant="outline" disabled={busy} onClick={() => close(false)}>
                Cancel
              </Button>
              <Button type="button" disabled={busy || !file} onClick={() => void runImport()}>
                <Upload className="size-4" />
                Validate & preview
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
