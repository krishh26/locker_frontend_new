"use client"

import { useEffect, useMemo, useState } from "react"
import { Link2 } from "lucide-react"
import { toast } from "sonner"
import { useRouter } from "@/i18n/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  useCreateStudioDesignMutation,
  useGetCanvaImportCapabilityQuery,
  useInspectCanvaImportUrlMutation,
  useUploadStudioImageMutation,
} from "@/store/api/studio/studioApi"
import {
  importStudioTemplateFile,
  isImportError,
  MAX_PPTX_BYTES,
  parseCanvaUrl,
  type StudioImportResult,
} from "../lib/import"
import { persistImportedImages } from "../lib/import/persist-images"

function apiErrorMessage(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: { message?: string } }).data
    if (typeof data?.message === "string") return data.message
  }
  return fallback
}

type Step = "url" | "export" | "preview" | "saving" | "done"

export function ImportCanvaDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const router = useRouter()
  const [step, setStep] = useState<Step>("url")
  const [url, setUrl] = useState("")
  const [keptUrl, setKeptUrl] = useState("")
  const [file, setFile] = useState<File | null>(null)
  const [name, setName] = useState("")
  const [progress, setProgress] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [details, setDetails] = useState<string[]>([])
  const [inspectMessage, setInspectMessage] = useState<string | null>(null)
  const [importResult, setImportResult] = useState<StudioImportResult | null>(null)
  const [createdId, setCreatedId] = useState<number | null>(null)

  const { data: capabilityData } = useGetCanvaImportCapabilityQuery(undefined, { skip: !open })
  const [inspectUrl, { isLoading: isInspecting }] = useInspectCanvaImportUrlMutation()
  const [uploadImage] = useUploadStudioImageMutation()
  const [createDesign, { isLoading: isCreating }] = useCreateStudioDesignMutation()

  const capability = capabilityData?.data
  const busy = isInspecting || isCreating || step === "saving"

  const reset = () => {
    setStep("url")
    setUrl("")
    setKeptUrl("")
    setFile(null)
    setName("")
    setProgress(null)
    setError(null)
    setDetails([])
    setInspectMessage(null)
    setImportResult(null)
    setCreatedId(null)
  }

  useEffect(() => {
    if (!open) reset()
  }, [open])

  const close = (next: boolean) => {
    if (!next) reset()
    onOpenChange(next)
  }

  const summaryLines = useMemo(() => {
    if (!importResult) return []
    const s = importResult.summary
    return [
      `Slides: ${s.pageCount}`,
      `Canvas: ${s.width}×${s.height}`,
      `Objects: ${s.textCount} text, ${s.imageCount} image, ${s.shapeCount} shape`,
      ...s.warnings,
    ]
  }, [importResult])

  const checkUrl = async () => {
    setError(null)
    setDetails([])
    const local = parseCanvaUrl(url)
    if (!local.ok) {
      setError(local.message)
      return
    }
    setProgress("Checking Canva access…")
    try {
      const result = await inspectUrl({ url: local.href }).unwrap()
      setKeptUrl(result.data.url)
      setInspectMessage(result.data.message)
      setStep("export")
      setProgress(null)
    } catch (err) {
      setProgress(null)
      setError(apiErrorMessage(err, "Could not check this Canva link."))
    }
  }

  const convertPptx = async () => {
    if (!file) {
      setError("Choose the PPTX file exported from Canva.")
      return
    }
    setError(null)
    setDetails([])
    setProgress("Converting slides into editable Locker Studio objects…")
    try {
      const result = await importStudioTemplateFile(file, {
        preferredName: name.trim() || undefined,
      })
      if (isImportError(result)) {
        setError(result.message)
        setDetails(result.details ?? [])
        setProgress(null)
        return
      }
      setImportResult(result)
      if (!name.trim()) setName(result.document.name)
      setStep("preview")
      setProgress(null)
    } catch (err) {
      setProgress(null)
      setError(apiErrorMessage(err, "PPTX conversion failed."))
    }
  }

  const createDocument = async () => {
    if (!importResult) return
    const documentName = name.trim() || importResult.document.name
    setStep("saving")
    setError(null)
    setProgress("Uploading images to secure storage…")
    try {
      const persisted = await persistImportedImages(importResult.document, async (image) => {
        const uploaded = await uploadImage(image).unwrap()
        return uploaded.data.url
      })
      setProgress("Creating a new Locker Studio document…")
      const created = await createDesign({
        name: documentName,
        document: { ...persisted.document, name: documentName },
      }).unwrap()
      setCreatedId(created.data.id)
      setImportResult({
        ...importResult,
        document: persisted.document,
        summary: {
          ...importResult.summary,
          warnings: [...importResult.summary.warnings, ...persisted.warnings],
        },
      })
      setStep("done")
      setProgress(null)
      toast.success("New document created from the Canva export")
    } catch (err) {
      setStep("preview")
      setProgress(null)
      setError(apiErrorMessage(err, "Could not create the document. You can retry without starting over."))
    }
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Import from Canva</DialogTitle>
        </DialogHeader>

        {step === "url" ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Paste a public Canva link to start. A public URL does not grant access to the editable
              design. This app will not scrape Canva or bypass access controls.
            </p>
            {capability ? (
              <div className="rounded-md border bg-muted/30 p-3 text-sm text-muted-foreground">
                <p className="font-medium text-foreground">Direct Canva API access</p>
                <p className="mt-1">{capability.reason}</p>
              </div>
            ) : null}
            <div className="space-y-1.5">
              <Label htmlFor="canva-import-url">Canva URL</Label>
              <Input
                id="canva-import-url"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                placeholder="https://www.canva.com/design/…"
              />
            </div>
          </div>
        ) : null}

        {step === "export" ? (
          <div className="space-y-3">
            <div className="rounded-md border bg-muted/30 p-3 text-sm">
              <p className="font-medium">Export required</p>
              <p className="mt-1 text-muted-foreground">
                {inspectMessage ||
                  "Direct authorized access to this design is unavailable. Export or download it as PPTX, then upload the file."}
              </p>
              <p className="mt-2 break-all text-xs text-muted-foreground">Saved link: {keptUrl}</p>
            </div>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
              <li>Open the saved Canva link.</li>
              <li>Download the design as PPTX.</li>
              <li>Upload that PPTX here. Slides become native pages with editable objects where the file contains them.</li>
            </ol>
            <div className="space-y-1.5">
              <Label htmlFor="canva-import-pptx">Canva PPTX export</Label>
              <Input
                id="canva-import-pptx"
                type="file"
                accept=".pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation"
                onChange={(event) => {
                  const next = event.target.files?.[0] ?? null
                  setFile(next)
                  setError(null)
                  if (next && !name.trim()) setName(next.name.replace(/\.pptx$/i, ""))
                }}
              />
              <p className="text-xs text-muted-foreground">
                Max {Math.round(MAX_PPTX_BYTES / (1024 * 1024))} MB. Entire slides are not flattened into images by default.
              </p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="canva-import-name">Document name</Label>
              <Input
                id="canva-import-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </div>
          </div>
        ) : null}

        {step === "preview" || step === "saving" ? (
          <div className="space-y-3">
            <div className="rounded-md border bg-muted/30 p-3 text-sm">
              <p className="font-medium">{name || importResult?.document.name}</p>
              <p className="mt-1 break-all text-xs text-muted-foreground">Canva link: {keptUrl}</p>
              <ul className="mt-2 space-y-1 text-muted-foreground">
                {summaryLines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </div>
            <p className="text-sm text-muted-foreground">
              A new document will be created. Existing designs are not overwritten.
            </p>
          </div>
        ) : null}

        {step === "done" ? (
          <div className="space-y-3 text-sm">
            <p className="font-medium">Import complete</p>
            <p className="text-muted-foreground">
              A new Locker Studio document was created from the uploaded PPTX. The original Canva link was kept for reference:
            </p>
            <p className="break-all text-xs text-muted-foreground">{keptUrl}</p>
          </div>
        ) : null}

        {error ? (
          <div className="rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm">
            <p className="font-medium text-destructive">{error}</p>
            {details.length ? (
              <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">
                {details.map((detail) => (
                  <li key={detail}>{detail}</li>
                ))}
              </ul>
            ) : null}
            {keptUrl ? (
              <p className="mt-2 break-all text-xs text-muted-foreground">Saved link: {keptUrl}</p>
            ) : null}
          </div>
        ) : null}
        {progress ? <p className="text-sm text-muted-foreground">{progress}</p> : null}

        <DialogFooter className="gap-2 sm:gap-0">
          {step === "url" ? (
            <>
              <Button type="button" variant="outline" disabled={busy} onClick={() => close(false)}>
                Cancel
              </Button>
              <Button type="button" disabled={busy || !url.trim()} onClick={() => void checkUrl()}>
                <Link2 className="size-4" />
                Check link
              </Button>
            </>
          ) : null}
          {step === "export" ? (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setStep("url")
                  setError(null)
                }}
              >
                Back
              </Button>
              <Button type="button" disabled={busy || !file} onClick={() => void convertPptx()}>
                Convert PPTX
              </Button>
            </>
          ) : null}
          {step === "preview" || step === "saving" ? (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => {
                  setStep("export")
                  setError(null)
                }}
              >
                Back
              </Button>
              <Button type="button" disabled={busy || !importResult} onClick={() => void createDocument()}>
                Create new document
              </Button>
            </>
          ) : null}
          {step === "done" ? (
            <>
              <Button type="button" variant="outline" onClick={() => close(false)}>
                Close
              </Button>
              <Button
                type="button"
                disabled={!createdId}
                onClick={() => {
                  if (!createdId) return
                  close(false)
                  router.push(`/locker-studio/${createdId}`)
                }}
              >
                Open editor
              </Button>
            </>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
