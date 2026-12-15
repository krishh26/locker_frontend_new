"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Copy,
  FileDown,
  Italic,
  Grid3x3,
  LayoutTemplate,
  Magnet,
  Maximize,
  Redo2,
  Ruler,
  PanelRight,
  SquareDashed,
  Strikethrough,
  Trash2,
  Underline,
  Undo2,
  ZoomIn,
  ZoomOut,
} from "lucide-react"
import { toast } from "sonner"
import { Link } from "@/i18n/navigation"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import {
  addElement,
  addPage,
  createId,
  createPage,
  createTextElement,
  createImageElement,
  duplicateElements,
  groupElements,
  ungroupElements,
  nudgeElements,
  placeElements,
  alignSelection,
  distributeElements,
  reorderLayer,
  duplicatePage,
  removeElements,
  removePage,
  reorderElement,
  updateElement,
  updatePage,
  movePage,
  PAGE_PRESETS,
  type StudioDocument,
  type StudioElement,
  type StudioPage,
} from "../lib/document"
import { commit, createHistory, redo, undo, type HistoryState } from "../lib/history"
import { StudioCanvas } from "./studio-canvas"
import { StudioPageMenu } from "./studio-page-menu"
import { StudioPages } from "./studio-pages"
import { StudioProperties } from "./studio-properties"
import { StudioHistory } from "./studio-history"
import { StudioTools } from "./studio-tools"
import { StudioIconButton } from "./studio-icon-button"
import { type StudioTemplate } from "../lib/templates"
import { StudioFontSelect } from "./studio-font-select"
import { GOOGLE_FONTS_STYLESHEET } from "../lib/fonts"
import { readStudioPreferences } from "../lib/preferences"
import { nextSaveAfterFailure } from "../lib/save-queue"
import {
  useCreateStudioTemplateMutation,
  useDownloadStudioExportMutation,
  useLazyGetStudioExportQuery,
  useSaveStudioDesignMutation,
  useStartStudioExportMutation,
  useUploadStudioImageMutation,
} from "@/store/api/studio/studioApi"
import { TEMPLATE_CATEGORIES } from "../lib/templates"

type SaveState = "saved" | "saving" | "error" | "conflict"

export function StudioEditor({
  designId,
  initialDocument,
  initialRevision,
}: {
  designId: number
  initialDocument: StudioDocument
  initialRevision: number
}) {
  const [history, setHistory] = useState<HistoryState>(() => createHistory(initialDocument))
  const [pageId, setPageId] = useState(() => history.present.pages[0].id)
  const [snap, setSnap] = useState(() => readStudioPreferences().snap)
  const [grid, setGrid] = useState(() => readStudioPreferences().grid)
  const [gridSize, setGridSize] = useState(16)
  const [rulers, setRulers] = useState(() => readStudioPreferences().rulers)
  const [showGuides, setShowGuides] = useState(() => readStudioPreferences().showGuides)
  const [showMargins, setShowMargins] = useState(() => readStudioPreferences().showMargins)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [zoom, setZoom] = useState(() => readStudioPreferences().defaultZoom)
  const [saveState, setSaveState] = useState<SaveState>("saved")
  const [revision, setRevision] = useState(initialRevision)
  const clipboard = useRef<StudioElement[]>([])
  const pageStyle = useRef<Pick<StudioPage, "background" | "width" | "height" | "backgroundImage" | "backgroundFit" | "backgroundPattern" | "gradientFrom" | "gradientTo"> | null>(null)
  const [menuPoint, setMenuPoint] = useState<{ x: number; y: number } | null>(null)
  const [panel, setPanel] = useState<null | "resize" | "timing" | "video">(null)
  const [timing, setTiming] = useState<Record<string, number>>({})
  const [canPaste, setCanPaste] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [playIndex, setPlayIndex] = useState(0)
  const replaceId = useRef<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const backgroundTarget = useRef(false)
  const [crop, setCrop] = useState<{ id: string; x: number; y: number; w: number; h: number } | null>(null)
  const revisionRef = useRef(initialRevision)
  const skipSave = useRef(true)
  const savingRef = useRef(false)
  const queuedRef = useRef<StudioDocument | null>(null)
  const [saveDesign] = useSaveStudioDesignMutation()
  const [uploadImage, { isLoading: isUploading }] = useUploadStudioImageMutation()
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [startExport, { isLoading: isExporting }] = useStartStudioExportMutation()
  const [fetchExport] = useLazyGetStudioExportQuery()
  const [downloadExport] = useDownloadStudioExportMutation()
  const [createTemplate, { isLoading: isSavingTemplate }] = useCreateStudioTemplateMutation()
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false)
  const [templateName, setTemplateName] = useState("")
  const [templateDescription, setTemplateDescription] = useState("")
  const [templateCategory, setTemplateCategory] = useState(TEMPLATE_CATEGORIES[0] ?? "General")
  const [templateTags, setTemplateTags] = useState("")
  const [templatePublish, setTemplatePublish] = useState(false)
  const [templateThumbFile, setTemplateThumbFile] = useState<File | null>(null)
  const doc = history.present

  const page = doc.pages.find((item) => item.id === pageId) ?? doc.pages[0]
  const selectedId = selectedIds.length === 1 ? selectedIds[0] : null
  const selected = selectedId ? page.elements.find((element) => element.id === selectedId) ?? null : null
  const setSelectedId = (id: string | null) => setSelectedIds(id ? [id] : [])

  useEffect(() => {
    if (!doc.pages.some((item) => item.id === pageId)) {
      setPageId(doc.pages[0].id)
    }
  }, [doc.pages, pageId])

  useEffect(() => {
    const link = document.createElement("link")
    link.rel = "stylesheet"
    link.href = GOOGLE_FONTS_STYLESHEET
    document.head.appendChild(link)
    return () => link.remove()
  }, [])

  const apply = useCallback((next: StudioDocument, nextSelection?: string | null) => {
    setHistory((current) => commit(current, next))
    if (nextSelection !== undefined) setSelectedIds(nextSelection ? [nextSelection] : [])
  }, [])

  const patchElement = useCallback(
    (id: string, patch: Partial<StudioElement>) => {
      apply(updateElement(doc, page.id, id, patch))
    },
    [apply, doc, page.id],
  )

  const onImageFiles = async (list: FileList | null) => {
    const files = list ? [...list] : []
    if (files.length === 0) return
    const tooLarge = files.some((file) => !file.type.startsWith("image/") || file.size > 8_000_000)
    if (tooLarge) {
      setUploadError("Use an image under 8 MB")
      toast.error("Use an image under 8 MB")
      backgroundTarget.current = false
      return
    }
    if (backgroundTarget.current) {
      backgroundTarget.current = false
      try {
        const uploaded = await uploadImage(files[0]).unwrap()
        apply(updatePage(doc, page.id, { backgroundImage: uploaded.data.url, backgroundFit: "cover" }))
      } catch {
        setUploadError("Could not upload the background")
        toast.error("Could not upload the background")
      }
      return
    }
    if (replaceId.current) {
      const id = replaceId.current
      replaceId.current = null
      try {
        const uploaded = await uploadImage(files[0]).unwrap()
        patchElement(id, { src: uploaded.data.url })
      } catch {
        setUploadError("Could not replace the image")
        toast.error("Could not replace the image")
      }
      return
    }
    setUploadError(null)
    const targetPageId = page.id
    const elements: StudioElement[] = []
    let failed = 0
    for (const [index, file] of files.entries()) {
      try {
        const uploaded = await uploadImage(file).unwrap()
        elements.push(createImageElement(uploaded.data.url, { x: 80 + index * 28, y: 80 + index * 28 }))
      } catch {
        failed += 1
      }
    }
    if (elements.length > 0) {
      setHistory((current) => {
        let next = current.present
        elements.forEach((element) => {
          next = addElement(next, targetPageId, element)
        })
        return commit(current, next)
      })
      setSelectedId(elements[elements.length - 1].id)
    }
    if (failed > 0) {
      const message = failed === 1 ? "Could not upload 1 image" : `Could not upload ${failed} images`
      setUploadError(message)
      toast.error(message)
    }
  }

  const flushSave = useCallback(async (snapshot: StudioDocument) => {
    if (savingRef.current) {
      queuedRef.current = snapshot
      return
    }
    savingRef.current = true
    setSaveState("saving")
    try {
      const saved = await saveDesign({
        id: designId,
        name: snapshot.name,
        revision: revisionRef.current,
        document: snapshot,
      }).unwrap()
      revisionRef.current = saved.data.revision
      setRevision(saved.data.revision)
      setSaveState("saved")
    } catch (error) {
      const status = typeof error === "object" && error && "status" in error ? (error as { status?: number }).status : 0
      const pending = queuedRef.current
      queuedRef.current = null
      savingRef.current = false
      const next = nextSaveAfterFailure(pending, snapshot, status ?? 0)
      if (next.retry) return flushSave(next.retry)
      setSaveState(next.state)
      return false
    }
    savingRef.current = false
    const pending = queuedRef.current
    queuedRef.current = null
    if (pending) return flushSave(pending)
    return true
  }, [designId, saveDesign])

  const exportPdf = async () => {
    const saved = await flushSave(history.present)
    if (!saved) {
      toast.error("Save the newsletter before exporting")
      return
    }
    try {
      const started = await startExport(designId).unwrap()
      const exportId = started.data.id
      for (let attempt = 0; attempt < 40; attempt += 1) {
        await new Promise((resolve) => window.setTimeout(resolve, 1000))
        const status = await fetchExport({ designId, exportId }).unwrap()
        if (status.data.status === "ready") {
          const file = await downloadExport({ designId, exportId }).unwrap()
          window.open(file.data.url, "_blank", "noopener,noreferrer")
          toast.success("PDF ready")
          return
        }
        if (status.data.status === "failed") {
          toast.error("PDF export failed")
          return
        }
      }
      toast.message("The PDF is still rendering. Check again in a moment.")
    } catch {
      toast.error("Could not export the PDF")
    }
  }

  const openSaveAsTemplate = () => {
    setTemplateName(history.present.name || "Untitled template")
    setTemplateDescription("")
    setTemplateCategory(TEMPLATE_CATEGORIES[0] ?? "General")
    setTemplateTags("")
    setTemplatePublish(false)
    setTemplateThumbFile(null)
    setTemplateDialogOpen(true)
  }

  const saveAsTemplate = async () => {
    const name = templateName.trim()
    if (!name) {
      toast.error("Template name is required")
      return
    }
    try {
      let thumbnail_url: string | undefined
      if (templateThumbFile) {
        const uploaded = await uploadImage(templateThumbFile).unwrap()
        thumbnail_url = uploaded.data.url
      }
      const first = history.present.pages[0]
      await createTemplate({
        name,
        description: templateDescription.trim(),
        category: templateCategory.trim() || "General",
        tags: templateTags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        document: history.present,
        width: first?.width,
        height: first?.height,
        status: templatePublish ? "published" : "draft",
        thumbnail_url: thumbnail_url ?? null,
      }).unwrap()
      toast.success(templatePublish ? "Template published to the library" : "Template saved as draft")
      setTemplateDialogOpen(false)
    } catch (error) {
      const message =
        error && typeof error === "object" && "data" in error
          ? (error as { data?: { message?: string } }).data?.message
          : undefined
      toast.error(typeof message === "string" ? message : "Could not save template")
    }
  }

  useEffect(() => {
    const onLeave = (event: BeforeUnloadEvent) => {
      if (saveState === "saved") return
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", onLeave)
    return () => window.removeEventListener("beforeunload", onLeave)
  }, [saveState])

  useEffect(() => {
    if (skipSave.current) {
      skipSave.current = false
      return
    }
    const handle = window.setTimeout(() => {
      void flushSave(history.present)
    }, 800)
    return () => window.clearTimeout(handle)
  }, [flushSave, history.present])

  const duplicateSelection = useCallback(() => {
    if (selectedIds.length === 0) return
    const result = duplicateElements(doc, page.id, selectedIds)
    apply(result.doc)
    setSelectedIds(result.newIds)
  }, [apply, doc, page.id, selectedIds])

  const deleteSelection = useCallback(() => {
    if (selectedIds.length === 0) return
    apply(removeElements(doc, page.id, selectedIds), null)
  }, [apply, doc, page.id, selectedIds])

  const copySelection = useCallback(() => {
    const elements = selectedIds.length > 0
      ? page.elements.filter((element) => selectedIds.includes(element.id))
      : page.elements
    if (elements.length === 0) {
      toast.message("Nothing on this page to copy")
      return
    }
    clipboard.current = elements
    pageStyle.current = null
    setCanPaste(true)
    toast.message(selectedIds.length > 0 ? "Copied" : "Page copied")
  }, [page.elements, selectedIds])

  const pasteClipboard = useCallback(() => {
    if (clipboard.current.length > 0) {
      let next = doc
      const ids: string[] = []
      clipboard.current.forEach((element) => {
        const copy = { ...element, id: createId(), x: element.x + 24, y: element.y + 24 }
        ids.push(copy.id)
        next = addElement(next, page.id, copy)
      })
      apply(next, ids[0] ?? null)
      setSelectedIds(ids)
      return
    }
    if (pageStyle.current) {
      apply(updatePage(doc, page.id, pageStyle.current))
      toast.message("Page style pasted")
      return
    }
    toast.message("Nothing to paste")
  }, [apply, doc, page.id])

  const duplicateCurrentPage = useCallback(() => {
    const result = duplicatePage(doc, page.id)
    apply(result.doc)
    setPageId(result.pageId)
    setSelectedIds([])
  }, [apply, doc, page.id])

  const addCurrentPage = useCallback(() => {
    const result = addPage(doc)
    apply(result.doc)
    setPageId(result.pageId)
    setSelectedIds([])
  }, [apply, doc])

  const addComment = useCallback(() => {
    const comment = createTextElement({
      text: "Comment",
      x: 72,
      y: 72,
      width: 280,
      height: 72,
      fontSize: 18,
      fontStyle: "normal",
      fill: "#92400e",
    })
    apply(addElement(doc, page.id, comment), comment.id)
  }, [apply, doc, page.id])

  const addGuide = useCallback((axis: "x" | "y") => {
    const guide = {
      id: createId(),
      axis,
      position: Math.round((axis === "x" ? page.width : page.height) / 2),
    }
    apply(updatePage(doc, page.id, { guides: [...(page.guides ?? []), guide] }))
    setShowGuides(true)
  }, [apply, doc, page.guides, page.height, page.id, page.width])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)
      const meta = event.metaKey || event.ctrlKey
      if (meta && event.key.toLowerCase() === "z") {
        event.preventDefault()
        setHistory((current) => (event.shiftKey ? redo(current) : undo(current)))
        return
      }
      if (meta && event.key.toLowerCase() === "y") {
        event.preventDefault()
        setHistory((current) => redo(current))
        return
      }
      if (typing) return
      if (meta && selected?.type === "text" && event.key.toLowerCase() === "b") {
        event.preventDefault()
        const italic = selected.fontStyle.includes("italic")
        const bold = selected.fontStyle.includes("bold")
        patchElement(selected.id, { fontStyle: bold ? (italic ? "italic" : "normal") : italic ? "bold italic" : "bold" })
      }
      if (meta && selected?.type === "text" && event.key.toLowerCase() === "i") {
        event.preventDefault()
        const bold = selected.fontStyle.includes("bold")
        const italic = selected.fontStyle.includes("italic")
        patchElement(selected.id, { fontStyle: italic ? (bold ? "bold" : "normal") : bold ? "bold italic" : "italic" })
      }
      if (meta && selected?.type === "text" && event.key.toLowerCase() === "u") {
        event.preventDefault()
        patchElement(selected.id, { underline: !selected.underline })
      }
      if (meta && event.key.toLowerCase() === "c" && !event.altKey) {
        event.preventDefault()
        copySelection()
      }
      if (meta && event.key.toLowerCase() === "v") {
        event.preventDefault()
        pasteClipboard()
      }
      if (meta && event.altKey && event.key.toLowerCase() === "n") {
        event.preventDefault()
        addComment()
      }
      if (meta && event.key === "Enter") {
        event.preventDefault()
        addCurrentPage()
      }
      if (meta && event.key.toLowerCase() === "a") {
        event.preventDefault()
        setSelectedIds(page.elements.filter((element) => !element.hidden).map((element) => element.id))
      }
      if (event.key === "Escape") setSelectedId(null)
      if ((event.key === "ArrowLeft" || event.key === "ArrowRight" || event.key === "ArrowUp" || event.key === "ArrowDown") && selectedIds.length > 0) {
        event.preventDefault()
        const step = event.shiftKey ? 10 : 1
        const dx = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : 0
        const dy = event.key === "ArrowUp" ? -step : event.key === "ArrowDown" ? step : 0
        apply(nudgeElements(doc, page.id, selectedIds, dx, dy))
      }
      if (meta && event.key.toLowerCase() === "d") {
        event.preventDefault()
        if (selectedIds.length > 0) duplicateSelection()
        else duplicateCurrentPage()
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault()
        deleteSelection()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [addComment, addCurrentPage, apply, copySelection, deleteSelection, doc, duplicateCurrentPage, duplicateSelection, page, pasteClipboard, patchElement, selected, selectedId, selectedIds])

  const pageThumbs = useMemo(() => doc.pages, [doc.pages])

  useEffect(() => {
    if (!playing) return
    const current = doc.pages[playIndex]
    const seconds = timing[`page:${current?.id}`] ?? 3
    const timer = window.setTimeout(() => {
      setPlayIndex((index) => (index + 1) % doc.pages.length)
    }, Math.max(1, seconds) * 1000)
    return () => window.clearTimeout(timer)
  }, [doc.pages, playIndex, playing, timing])

  return (
    <div className="-my-4 flex h-[calc(100dvh-7.5rem)] min-h-[640px] flex-col overflow-hidden border-y bg-background md:-my-6">
      <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/locker-studio">Documents</Link>
        </Button>
        <Input
          key={doc.id + doc.name}
          defaultValue={doc.name}
          onBlur={(event) => {
            const name = event.target.value.trim() || "Untitled newsletter"
            if (name !== doc.name) apply({ ...doc, name })
          }}
          className="h-8 max-w-xs"
          aria-label="Document name"
        />
        <Separator orientation="vertical" className="mx-1 h-6" />
        <StudioIconButton label="Undo" disabled={history.past.length === 0} onClick={() => setHistory((current) => undo(current))}>
          <Undo2 className="size-[18px]" />
        </StudioIconButton>
        <StudioIconButton label="Redo" disabled={history.future.length === 0} onClick={() => setHistory((current) => redo(current))}>
          <Redo2 className="size-[18px]" />
        </StudioIconButton>
        <Separator orientation="vertical" className="mx-1 h-6" />
        <StudioIconButton label="Zoom out" onClick={() => setZoom((value) => Math.max(0.25, Number((value - 0.1).toFixed(2))))}>
          <ZoomOut className="size-[18px]" />
        </StudioIconButton>
        <span className="w-12 text-center text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
        <StudioIconButton label="Zoom in" onClick={() => setZoom((value) => Math.min(2, Number((value + 0.1).toFixed(2))))}>
          <ZoomIn className="size-[18px]" />
        </StudioIconButton>
        <StudioIconButton label="Fit page" onClick={() => setZoom(Math.min(1.5, Math.max(0.25, 720 / page.width)))}>
          <Maximize className="size-[18px]" />
        </StudioIconButton>
        <StudioIconButton label={rulers ? "Hide rulers" : "Show rulers"} variant={rulers ? "secondary" : "ghost"} aria-pressed={rulers} onClick={() => setRulers((value) => !value)}>
          <Ruler className="size-[18px]" />
        </StudioIconButton>
        <StudioIconButton label={showGuides ? "Hide guides" : "Show guides"} variant={showGuides ? "secondary" : "ghost"} aria-pressed={showGuides} onClick={() => setShowGuides((value) => !value)}>
          <SquareDashed className="size-[18px]" />
        </StudioIconButton>
        <StudioIconButton label={showMargins ? "Hide page margins" : "Show page margins"} variant={showMargins ? "secondary" : "ghost"} aria-pressed={showMargins} onClick={() => setShowMargins((value) => !value)}>
          <span className="text-[10px]">M</span>
        </StudioIconButton>
        <StudioIconButton label={snap ? "Turn snapping off" : "Snap to edges, objects, margins and guides"} variant={snap ? "secondary" : "ghost"} aria-pressed={snap} onClick={() => setSnap((value) => !value)}>
          <Magnet className="size-[18px]" />
        </StudioIconButton>
        <StudioIconButton label={grid ? "Hide grid" : "Show grid"} variant={grid ? "secondary" : "ghost"} aria-pressed={grid} onClick={() => setGrid((value) => !value)}>
          <Grid3x3 className="size-[18px]" />
        </StudioIconButton>
        {grid ? (
          <select aria-label="Grid spacing" className="h-8 rounded-md border bg-background px-1 text-xs" value={gridSize} onChange={(event) => setGridSize(Number(event.target.value))}>
            <option value={8}>8</option>
            <option value={16}>16</option>
            <option value={32}>32</option>
          </select>
        ) : null}
        {selected?.type === "text" ? (
          <>
            <Separator orientation="vertical" className="mx-1 h-6" />
            <div className="flex items-center">
              <StudioIconButton label="Decrease font size" onClick={() => patchElement(selected.id, { fontSize: Math.max(1, selected.fontSize - 1) })}>
                <span className="text-sm">−</span>
              </StudioIconButton>
              <Input
                aria-label="Font size"
                type="number"
                value={selected.fontSize}
                onChange={(event) => patchElement(selected.id, { fontSize: Math.max(1, Number(event.target.value) || 1) })}
                className="h-8 w-14 px-1 text-center"
              />
              <StudioIconButton label="Increase font size" onClick={() => patchElement(selected.id, { fontSize: selected.fontSize + 1 })}>
                <span className="text-sm">+</span>
              </StudioIconButton>
            </div>
            <StudioFontSelect
              value={selected.fontFamily}
              className="h-8 w-40"
              onChange={(fontFamily) => patchElement(selected.id, { fontFamily })}
            />
            <StudioIconButton
              variant={selected.fontStyle.includes("bold") ? "secondary" : "ghost"}
              label="Bold"
              onClick={() => {
                const italic = selected.fontStyle.includes("italic")
                const bold = selected.fontStyle.includes("bold")
                const next = bold ? (italic ? "italic" : "normal") : italic ? "bold italic" : "bold"
                patchElement(selected.id, { fontStyle: next })
              }}
            >
              <Bold className="size-[18px]" />
            </StudioIconButton>
            <StudioIconButton
              variant={selected.fontStyle.includes("italic") ? "secondary" : "ghost"}
              label="Italic"
              onClick={() => {
                const bold = selected.fontStyle.includes("bold")
                const italic = selected.fontStyle.includes("italic")
                const next = italic ? (bold ? "bold" : "normal") : bold ? "bold italic" : "italic"
                patchElement(selected.id, { fontStyle: next })
              }}
            >
              <Italic className="size-[18px]" />
            </StudioIconButton>
            <StudioIconButton
              variant={selected.underline ? "secondary" : "ghost"}
              label="Underline"
              onClick={() => patchElement(selected.id, { underline: !selected.underline })}
            >
              <Underline className="size-[18px]" />
            </StudioIconButton>
            <StudioIconButton
              variant={selected.strikethrough ? "secondary" : "ghost"}
              label="Strikethrough"
              onClick={() => patchElement(selected.id, { strikethrough: !selected.strikethrough })}
            >
              <Strikethrough className="size-[18px]" />
            </StudioIconButton>
            {(["left", "center", "right", "justify"] as const).map((align) => {
              const Icon = align === "left" ? AlignLeft : align === "center" ? AlignCenter : align === "right" ? AlignRight : AlignJustify
              return (
                <StudioIconButton key={align} variant={selected.align === align ? "secondary" : "ghost"} label={`Align ${align}`} onClick={() => patchElement(selected.id, { align })}>
                  <Icon className="size-[18px]" />
                </StudioIconButton>
              )
            })}
            <Input aria-label="Text colour" type="color" value={/^#[0-9a-fA-F]{6}$/.test(selected.fill) ? selected.fill : "#111827"} onChange={(event) => patchElement(selected.id, { fill: event.target.value })} className="h-8 w-10 p-1" />
          </>
        ) : null}
        <StudioHistory designId={designId} revision={revision} disabled={saveState === "saving"} />
        {saveState === "conflict" ? (
          <Button variant="outline" size="sm" onClick={() => window.location.reload()}>Reload</Button>
        ) : null}
        <span className="text-xs text-muted-foreground">
          {saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved" : saveState === "conflict" ? "Newer copy on the server" : "Save failed"}
          {saveState === "error" ? (
            <button type="button" className="ml-2 underline" onClick={() => void flushSave(history.present)}>Retry</button>
          ) : null}
        </span>
        <StudioIconButton label={isExporting ? "Exporting PDF" : "Export PDF"} disabled={isExporting || saveState === "conflict"} onClick={() => void exportPdf()}>
          <FileDown className="size-[18px]" />
        </StudioIconButton>
        <StudioIconButton
          label="Save as Template"
          disabled={isSavingTemplate || isUploading}
          onClick={openSaveAsTemplate}
        >
          <LayoutTemplate className="size-[18px]" />
        </StudioIconButton>
        <div className="ml-auto flex items-center gap-1">
          <Popover>
            <PopoverTrigger asChild>
              <Button size="icon" variant="ghost" aria-label="Properties" className="size-8">
                <PanelRight className="size-[18px]" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" className="w-auto p-3">
              <StudioProperties
                page={page}
                element={selected}
                onPageChange={(patch) => apply(updatePage(doc, page.id, patch))}
                onElementChange={(patch) => {
                  if (!selected) return
                  patchElement(selected.id, patch)
                }}
                onReorder={(direction) => {
                  if (!selected) return
                  apply(reorderElement(doc, page.id, selected.id, direction))
                }}
                onLayerPatch={patchElement}
                selectedIds={selectedIds}
                onSelectIds={setSelectedIds}
                onAlign={(edge) => apply(alignSelection(doc, page.id, selectedIds, edge))}
                onDistribute={(axis) => apply(distributeElements(doc, page.id, selectedIds, axis))}
                onGroup={() => apply(groupElements(doc, page.id, selectedIds))}
                onUngroup={() => apply(ungroupElements(doc, page.id, selectedIds))}
                onReorderLayer={(id, index) => apply(reorderLayer(doc, page.id, id, index))}
                onDuplicateLayer={(id) => {
                  const result = duplicateElements(doc, page.id, [id])
                  apply(result.doc, result.newIds[0] ?? null)
                }}
                onDeleteLayer={(id) => apply(removeElements(doc, page.id, [id]), selectedId === id ? null : undefined)}
                crop={crop}
                onStartCrop={() => {
                  if (selected?.type !== "image") return
                  setCrop({
                    id: selected.id,
                    x: selected.cropX ?? 0,
                    y: selected.cropY ?? 0,
                    w: selected.cropWidth ?? 1,
                    h: selected.cropHeight ?? 1,
                  })
                }}
                onApplyCrop={() => {
                  if (!crop) return
                  patchElement(crop.id, { cropX: crop.x, cropY: crop.y, cropWidth: crop.w, cropHeight: crop.h })
                  setCrop(null)
                }}
                onCancelCrop={() => setCrop(null)}
                onReplaceImage={() => {
                  if (!selected) return
                  replaceId.current = selected.id
                  fileRef.current?.click()
                }}
              />
            </PopoverContent>
          </Popover>
          <StudioIconButton label="Duplicate object" disabled={!selected} onClick={duplicateSelection}>
            <Copy className="size-[18px]" />
          </StudioIconButton>
          <StudioIconButton label="Delete object" disabled={!selected} onClick={deleteSelection}>
            <Trash2 className="size-[18px]" />
          </StudioIconButton>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        <StudioTools
          background={page.background}
          backgroundImage={page.backgroundImage}
          uploading={isUploading}
          uploadError={uploadError}
          canEditSelection={Boolean(selected)}
          onDuplicate={duplicateSelection}
          onDelete={deleteSelection}
          uploads={doc.pages.flatMap((item) => item.elements.filter((element) => element.type === "image").map((element) => ({ src: element.src })))}
          onBackground={(color) => apply(updatePage(doc, page.id, { background: color, gradientFrom: undefined, gradientTo: undefined }))}
          onGradient={(from, to) => apply(updatePage(doc, page.id, { gradientFrom: from, gradientTo: to }))}
          onBackgroundFit={(fit) => apply(updatePage(doc, page.id, { backgroundFit: fit }))}
          onPattern={(pattern) => apply(updatePage(doc, page.id, { backgroundPattern: pattern }))}
          onResetBackground={() => apply(updatePage(doc, page.id, { background: "#ffffff", backgroundImage: undefined, backgroundPattern: undefined, gradientFrom: undefined, gradientTo: undefined }))}
          onBackgroundAll={(color) => {
            let next = doc
            doc.pages.forEach((item) => {
              next = updatePage(next, item.id, { background: color })
            })
            apply(next)
          }}
          onBackgroundImage={() => {
            backgroundTarget.current = true
            fileRef.current?.click()
          }}
          onUpload={() => fileRef.current?.click()}
          onAdd={(element) => apply(addElement(doc, page.id, element), element.id)}
          onInsertTemplate={(template: StudioTemplate) => {
            const nextPage = createPage(doc.pages.length + 1, {
              name: template.name,
              width: template.width,
              height: template.height,
              background: template.background,
              elements: template.build(),
            })
            apply({ ...doc, pages: [...doc.pages, nextPage] })
            setPageId(nextPage.id)
            setSelectedIds([])
          }}
          onReplaceTemplate={(template: StudioTemplate) => {
            const confirmed = window.confirm(`Replace “${page.name}” with ${template.name}?`)
            if (!confirmed) return
            apply(updatePage(doc, page.id, {
              name: template.name,
              width: template.width,
              height: template.height,
              background: template.background,
              elements: template.build(),
            }))
            setSelectedIds([])
          }}
        />
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(event) => {
            void onImageFiles(event.target.files)
            event.target.value = ""
          }}
        />

        <div className="relative flex min-w-0 flex-1 flex-col">
          <StudioCanvas
            page={page}
            zoom={zoom}
            selectedIds={selectedIds}
            onSelect={setSelectedIds}
            onChange={patchElement}
            onCommit={(patches) => apply(placeElements(doc, page.id, patches))}
            snap={snap}
            grid={grid}
            gridSize={gridSize}
            rulers={rulers}
            showGuides={showGuides}
            showMargins={showMargins}
            onGuides={(guides) => apply(updatePage(doc, page.id, { guides }))}
            crop={crop}
            onCrop={setCrop}
            onContextMenu={(event) => {
              event.preventDefault()
              setMenuPoint({ x: event.clientX, y: event.clientY })
            }}
          />
          <div className="pointer-events-none absolute bottom-4 left-1/2 z-30 -translate-x-1/2">
          <StudioPages
            pages={pageThumbs}
            activeId={page.id}
            onSelect={(id) => {
              setPageId(id)
              setSelectedId(null)
            }}
            onAdd={() => {
              const result = addPage(doc)
              apply(result.doc)
              setPageId(result.pageId)
              setSelectedId(null)
            }}
            onDuplicate={() => {
              const result = duplicatePage(doc, page.id)
              apply(result.doc)
              setPageId(result.pageId)
              setSelectedId(null)
            }}
            onMove={(direction) => apply(movePage(doc, page.id, direction))}
            onDelete={() => {
              if (doc.pages.length <= 1) {
                toast.message("A newsletter needs at least one page")
                return
              }
              const confirmed = window.confirm(`Delete “${page.name}”?`)
              if (!confirmed) return
              const next = removePage(doc, page.id)
              apply(next)
              setPageId(next.pages[0].id)
              setSelectedId(null)
            }}
          />
          </div>
        </div>
      </div>
      <StudioPageMenu
        point={menuPoint}
        onClose={() => setMenuPoint(null)}
        canPaste={canPaste}
        guidesOn={showGuides}
        onCopy={copySelection}
        onCopyStyle={() => {
          pageStyle.current = {
            background: page.background,
            width: page.width,
            height: page.height,
            backgroundImage: page.backgroundImage,
            backgroundFit: page.backgroundFit,
            backgroundPattern: page.backgroundPattern,
            gradientFrom: page.gradientFrom,
            gradientTo: page.gradientTo,
          }
          clipboard.current = []
          setCanPaste(true)
          toast.message("Page style copied")
        }}
        onPaste={pasteClipboard}
        onDuplicatePage={duplicateCurrentPage}
        onAddPage={addCurrentPage}
        onComment={addComment}
        onTiming={() => setPanel("timing")}
        onResize={() => setPanel("resize")}
        onToggleGuides={() => setShowGuides((value) => !value)}
        onAddGuide={addGuide}
        onClearGuides={() => apply(updatePage(doc, page.id, { guides: [] }))}
        onVideo={() => setPanel("video")}
        onWhiteboard={() => {
          apply(updatePage(doc, page.id, { width: 1920, height: 1080, background: page.background || "#ffffff" }))
          toast.message("Page expanded to a whiteboard")
        }}
      />
      <Dialog open={templateDialogOpen} onOpenChange={setTemplateDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Save as Template</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="save-template-name">Name</Label>
              <Input
                id="save-template-name"
                value={templateName}
                onChange={(event) => setTemplateName(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="save-template-description">Description</Label>
              <Textarea
                id="save-template-description"
                value={templateDescription}
                onChange={(event) => setTemplateDescription(event.target.value)}
                rows={3}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="save-template-category">Category</Label>
              <Input
                id="save-template-category"
                list="studio-template-categories"
                value={templateCategory}
                onChange={(event) => setTemplateCategory(event.target.value)}
              />
              <datalist id="studio-template-categories">
                {TEMPLATE_CATEGORIES.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="save-template-tags">Tags (comma separated)</Label>
              <Input
                id="save-template-tags"
                value={templateTags}
                onChange={(event) => setTemplateTags(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="save-template-thumb">Thumbnail (optional)</Label>
              <Input
                id="save-template-thumb"
                type="file"
                accept="image/*"
                onChange={(event) => setTemplateThumbFile(event.target.files?.[0] ?? null)}
              />
            </div>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={templatePublish}
                onChange={(event) => setTemplatePublish(event.target.checked)}
              />
              Publish immediately to the Template Library
            </label>
            <p className="text-xs text-muted-foreground">
              Saves a snapshot of this design as a reusable template. Your current document stays unchanged.
            </p>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setTemplateDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              disabled={isSavingTemplate || isUploading || !templateName.trim()}
              onClick={() => void saveAsTemplate()}
            >
              {isSavingTemplate || isUploading ? "Saving…" : "Save template"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={panel !== null} onOpenChange={(open) => { if (!open) setPanel(null) }}>
        <DialogContent>
          {panel === "resize" ? (
            <>
              <DialogHeader>
                <DialogTitle>Resize page</DialogTitle>
              </DialogHeader>
              <div className="grid grid-cols-2 gap-2">
                {PAGE_PRESETS.map((preset) => (
                  <Button
                    key={preset.id}
                    type="button"
                    variant="outline"
                    onClick={() => {
                      apply(updatePage(doc, page.id, { width: preset.width, height: preset.height }))
                      setPanel(null)
                    }}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </>
          ) : null}
          {panel === "timing" ? (
            <>
              <DialogHeader>
                <DialogTitle>Element timing</DialogTitle>
              </DialogHeader>
              <div className="max-h-80 space-y-2 overflow-y-auto">
                {page.elements.length === 0 ? <p className="text-sm text-muted-foreground">This page has no elements yet.</p> : null}
                {page.elements.map((element, index) => (
                  <label key={element.id} className="flex items-center justify-between gap-3 text-sm">
                    <span className="truncate">{element.name || `${element.type} ${index + 1}`}</span>
                    <Input
                      type="number"
                      min={0}
                      className="h-8 w-24"
                      aria-label="Seconds"
                      value={timing[element.id] ?? 0}
                      onChange={(event) => {
                        const seconds = Number(event.target.value)
                        setTiming((current) => ({ ...current, [element.id]: Number.isFinite(seconds) ? seconds : 0 }))
                      }}
                    />
                  </label>
                ))}
              </div>
            </>
          ) : null}
          {panel === "video" ? (
            <>
              <DialogHeader>
                <DialogTitle>Edit as video</DialogTitle>
              </DialogHeader>
              <label className="flex items-center justify-between gap-3 text-sm">
                Seconds on this page
                <Input
                  type="number"
                  min={1}
                  className="h-8 w-24"
                  value={timing[`page:${page.id}`] ?? 3}
                  onChange={(event) => {
                    const seconds = Number(event.target.value)
                    setTiming((current) => ({ ...current, [`page:${page.id}`]: Number.isFinite(seconds) ? seconds : 3 }))
                  }}
                />
              </label>
              <Button
                type="button"
                onClick={() => {
                  setPlayIndex(doc.pages.findIndex((item) => item.id === page.id))
                  setPlaying(true)
                  setPanel(null)
                }}
              >
                Play pages
              </Button>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
      {playing ? (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/80 text-white">
          <p className="text-3xl font-semibold">{doc.pages[playIndex]?.name ?? "Page"}</p>
          <p className="text-sm text-white/80">{playIndex + 1} of {doc.pages.length}</p>
          <Button type="button" variant="secondary" onClick={() => setPlaying(false)}>Stop</Button>
        </div>
      ) : null}
    </div>
  )
}
