"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import {
  Copy,
  FileDown,
  LayoutTemplate,
  Maximize,
  Redo2,
  PanelRight,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
  MoreHorizontal,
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
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  addElement,
  addPage,
  createId,
  createPage,
  createTextElement,
  createImageElement,
  fitImageOnPage,
  duplicateElements,
  groupElements,
  ungroupElements,
  nudgeElements,
  placeElements,
  alignElement,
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
  type TextElement,
} from "../lib/document"
import { commit, createHistory, redo, undo, type HistoryState } from "../lib/history"
import { StudioCanvas } from "./studio-canvas"
import { StudioPageMenu } from "./studio-page-menu"
import { StudioPages } from "./studio-pages"
import { StudioProperties } from "./studio-properties"
import { StudioHistory } from "./studio-history"
import { StudioTools, type StudioPanel } from "./studio-tools"
import { StudioPageToolbar } from "./studio-page-toolbar"
import { parseBackgroundHex, rememberBackgroundColor, withDefaultPageBackgrounds } from "../lib/background"
import { StudioIconButton } from "./studio-icon-button"
import { type StudioTemplate } from "../lib/templates"
import { StudioPositionPanel } from "./studio-position-panel"
import { loadStudioFont, preloadDocumentFonts } from "../lib/font-loader"
import { fittedTextElement, fittedTextPatch } from "../lib/text-metrics"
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
import { clearFrameImage, isPhotoFrame, placeImageInFrame } from "../lib/frames"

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
  const [history, setHistory] = useState<HistoryState>(() => createHistory(withDefaultPageBackgrounds(initialDocument)))
  const [pageId, setPageId] = useState(() => history.present.pages[0].id)
  const [snap, setSnap] = useState(() => readStudioPreferences().snap)
  const [grid, setGrid] = useState(() => readStudioPreferences().grid)
  const [gridSize, setGridSize] = useState(16)
  const [rulers, setRulers] = useState(() => readStudioPreferences().rulers)
  const [showGuides, setShowGuides] = useState(() => readStudioPreferences().showGuides)
  const [showMargins, setShowMargins] = useState(() => readStudioPreferences().showMargins)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [pageSelected, setPageSelected] = useState(false)
  const [panelRequest, setPanelRequest] = useState<StudioPanel>(null)
  const [panelNonce, setPanelNonce] = useState(0)
  const backgroundGesture = useRef<StudioDocument | null>(null)
  const pageIdRef = useRef(pageId)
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
  const [frameEdit, setFrameEdit] = useState<{ id: string; offsetX: number; offsetY: number; scale: number } | null>(null)
  const [positionOpen, setPositionOpen] = useState(false)
  const [animationPreview, setAnimationPreview] = useState(0)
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
  pageIdRef.current = page.id
  const selectedId = selectedIds.length === 1 ? selectedIds[0] : null
  const selected = selectedId ? page.elements.find((element) => element.id === selectedId) ?? null : null
  const setSelectedId = (id: string | null) => {
    setSelectedIds(id ? [id] : [])
    setPageSelected(false)
  }
  const selectObjects = (ids: string[]) => {
    setSelectedIds(ids)
    setPageSelected(false)
    if (ids.length > 0) {
      setPanelRequest(null)
      setPanelNonce((value) => value + 1)
    }
  }
  const selectPage = () => {
    setSelectedIds([])
    setPageSelected(true)
    setPanelRequest("background")
    setPanelNonce((value) => value + 1)
  }
  const clearSelection = () => {
    setSelectedIds([])
    setPageSelected(false)
  }
  const paintBackground = (color: string) => {
    const parsed = parseBackgroundHex(color)
    if (!parsed) return
    rememberBackgroundColor(parsed)
    apply(updatePage(doc, page.id, { background: parsed, gradientFrom: undefined, gradientTo: undefined, backgroundImage: undefined }))
  }
  const previewPagePatch = (patch: Partial<StudioPage>) => {
    setHistory((current) => {
      if (!backgroundGesture.current) backgroundGesture.current = current.present
      return {
        ...current,
        present: updatePage(current.present, pageIdRef.current, patch),
      }
    })
  }
  const commitBackgroundGesture = () => {
    const base = backgroundGesture.current
    backgroundGesture.current = null
    if (!base) return
    setHistory((current) => (current.present === base ? current : commit({ ...current, present: base }, current.present)))
  }
  const previewBackground = (color: string) => {
    const parsed = parseBackgroundHex(color)
    if (!parsed) return
    previewPagePatch({ background: parsed, gradientFrom: undefined, gradientTo: undefined, backgroundImage: undefined })
  }
  const previewGradient = (from: string, to: string) => {
    const start = parseBackgroundHex(from)
    const end = parseBackgroundHex(to)
    if (!start || !end) return
    previewPagePatch({ gradientFrom: start, gradientTo: end, backgroundImage: undefined })
  }

  useEffect(() => {
    if (!doc.pages.some((item) => item.id === pageId)) {
      setPageId(doc.pages[0].id)
    }
  }, [doc.pages, pageId])

  useEffect(() => {
    void preloadDocumentFonts(doc)
  }, [doc])

  const settleHistory = (current: HistoryState): HistoryState => {
    const base = backgroundGesture.current
    backgroundGesture.current = null
    if (!base || current.present === base) return current
    return commit({ ...current, present: base }, current.present)
  }
  const apply = useCallback((next: StudioDocument, nextSelection?: string | null) => {
    setHistory((current) => commit(settleHistory(current), next))
    if (nextSelection !== undefined) {
      setSelectedIds(nextSelection ? [nextSelection] : [])
      setPageSelected(false)
    }
  }, [])

  const patchElement = useCallback(
    (id: string, patch: Partial<StudioElement>) => {
      const current = page.elements.find((element) => element.id === id)
      const nextPatch = current?.type === "text" ? fittedTextPatch(current, patch as Partial<TextElement>) : patch
      apply(updateElement(doc, page.id, id, nextPatch))
    },
    [apply, doc, page.elements, page.id],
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
        selectPage()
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
        const target = doc.pages.flatMap((item) => item.elements).find((element) => element.id === id)
        patchElement(id, target && isPhotoFrame(target) ? placeImageInFrame(target, uploaded.data.url) : { src: uploaded.data.url })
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
        const size = await new Promise<{ width: number; height: number }>((resolve) => {
          const image = new window.Image()
          image.onload = () => resolve({ width: image.naturalWidth || 280, height: image.naturalHeight || 180 })
          image.onerror = () => resolve({ width: 280, height: 180 })
          image.src = uploaded.data.url
        })
        const placed = fitImageOnPage(size.width, size.height, page.width, page.height)
        elements.push(createImageElement(uploaded.data.url, {
          ...placed,
          x: placed.x + index * 16,
          y: placed.y + index * 16,
          lockRatio: true,
          name: file.name,
        }))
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
    selectObjects(result.newIds)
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
      selectObjects(ids)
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
    clearSelection()
  }, [apply, doc, page.id])

  const addCurrentPage = useCallback(() => {
    const result = addPage(doc)
    apply(result.doc)
    setPageId(result.pageId)
    clearSelection()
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
      if (typing) return
      if (meta && event.key.toLowerCase() === "z") {
        event.preventDefault()
        setHistory((current) => (event.shiftKey ? redo(settleHistory(current)) : undo(settleHistory(current))))
        return
      }
      if (meta && event.key.toLowerCase() === "y") {
        event.preventDefault()
        setHistory((current) => redo(settleHistory(current)))
        return
      }
      if (meta && selected?.type === "text" && event.key.toLowerCase() === "b") {
        event.preventDefault()
        const italic = selected.fontStyle.includes("italic")
        const bold = selected.fontStyle.includes("bold")
        patchSelectedText({ fontStyle: bold ? (italic ? "italic" : "normal") : italic ? "bold italic" : "bold" })
      }
      if (meta && selected?.type === "text" && event.key.toLowerCase() === "i") {
        event.preventDefault()
        const bold = selected.fontStyle.includes("bold")
        const italic = selected.fontStyle.includes("italic")
        patchSelectedText({ fontStyle: italic ? (bold ? "bold" : "normal") : bold ? "bold italic" : "italic" })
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
        selectObjects(page.elements.filter((element) => !element.hidden).map((element) => element.id))
      }
      if (event.key === "Escape") {
        if (document.querySelector("[data-slot='popover-content'][data-state='open'], [data-slot='dropdown-menu-content'][data-state='open']")) return
        setSelectedId(null)
      }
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
  const selectedTextIds = selectedIds.filter((id) => page.elements.some((element) => element.id === id && element.type === "text"))
  const textElement = selectedTextIds.length > 0 && selectedTextIds.length === selectedIds.length
    ? page.elements.find((element) => element.id === selectedTextIds[0] && element.type === "text") ?? null
    : selected?.type === "text" ? selected : null
  const textToolbarElement = textElement && textElement.type === "text" ? textElement : null
  const patchSelectedText = (patch: Partial<StudioElement>) => {
    const ids = selectedTextIds.length > 0 ? selectedTextIds : textToolbarElement ? [textToolbarElement.id] : []
    if (ids.length === 0) return
    void (async () => {
      if ("fontFamily" in patch || "fontStyle" in patch) {
        const family = "fontFamily" in patch && typeof patch.fontFamily === "string" ? patch.fontFamily : textToolbarElement?.fontFamily ?? "Arial"
        const style = ("fontStyle" in patch && typeof patch.fontStyle === "string" ? patch.fontStyle : textToolbarElement?.fontStyle ?? "normal") as "normal" | "bold" | "italic" | "bold italic"
        const loaded = await loadStudioFont(family, style)
        if (!loaded && "fontFamily" in patch) return
      }
      let next = doc
      ids.forEach((id) => {
        next = updateElement(next, page.id, id, patch)
      })
      apply(next)
    })()
  }
  const toolbarGroup = "flex shrink-0 items-center gap-2"
  const toolbarSeparator = "mx-2 hidden h-6 sm:block"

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
    <div className="@container/studio -my-4 flex h-[calc(100dvh-var(--header-height))] min-h-0 w-full min-w-0 max-w-full flex-col overflow-hidden bg-[#f3f4f6] md:-my-6">
      <header className="flex w-full min-w-0 max-w-full shrink-0 flex-col border-b border-black/5 bg-white">
        <div className="flex h-12 w-full min-w-0 shrink-0 flex-nowrap items-center gap-2 overflow-x-auto px-3 sm:gap-0 md:px-4">
        <div className="flex min-w-0 items-center gap-2">
        <Button variant="ghost" size="sm" asChild className="shrink-0">
          <Link href="/locker-studio">Documents</Link>
        </Button>
        <Input
          key={doc.id + doc.name}
          defaultValue={doc.name}
          onBlur={(event) => {
            const name = event.target.value.trim() || "Untitled newsletter"
            if (name !== doc.name) apply({ ...doc, name })
          }}
          className="h-8 w-28 min-w-0 max-w-[12rem] border-transparent bg-transparent shadow-none hover:border-input focus-visible:border-input sm:w-40 md:max-w-xs"
          aria-label="Document name"
        />
        </div>
        <Separator orientation="vertical" className={toolbarSeparator} />
        <div className={toolbarGroup}>
        <StudioIconButton label="Undo" disabled={history.past.length === 0} onClick={() => setHistory((current) => undo(settleHistory(current)))}>
          <Undo2 className="size-[18px]" />
        </StudioIconButton>
        <StudioIconButton label="Redo" disabled={history.future.length === 0} onClick={() => setHistory((current) => redo(settleHistory(current)))}>
          <Redo2 className="size-[18px]" />
        </StudioIconButton>
        </div>
        <Separator orientation="vertical" className={toolbarSeparator} />
        <div className="flex shrink-0 items-center">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="size-8" aria-label="View options">
                <MoreHorizontal className="size-[18px]" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" collisionPadding={8} className="w-52">
              <DropdownMenuCheckboxItem checked={rulers} onCheckedChange={(checked) => setRulers(Boolean(checked))}>Rulers</DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem checked={showGuides} onCheckedChange={(checked) => setShowGuides(Boolean(checked))}>Guides</DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem checked={showMargins} onCheckedChange={(checked) => setShowMargins(Boolean(checked))}>Page margins</DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem checked={snap} onCheckedChange={(checked) => setSnap(Boolean(checked))}>Snap</DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem checked={grid} onCheckedChange={(checked) => setGrid(Boolean(checked))}>Grid</DropdownMenuCheckboxItem>
              {grid ? (
                <DropdownMenuItem onSelect={(event) => event.preventDefault()} className="justify-between">
                  Grid spacing
                  <select aria-label="Grid spacing" className="h-7 rounded-md border bg-background px-1 text-xs" value={gridSize} onChange={(event) => setGridSize(Number(event.target.value))}>
                    <option value={8}>8</option>
                    <option value={16}>16</option>
                    <option value={32}>32</option>
                  </select>
                </DropdownMenuItem>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <Separator orientation="vertical" className={toolbarSeparator} />
        <div className={toolbarGroup}>
        <StudioHistory designId={designId} revision={revision} disabled={saveState === "saving"} />
        {saveState === "conflict" ? (
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="outline" size="sm" className="h-8 shrink-0">Conflict</Button>
            </PopoverTrigger>
            <PopoverContent align="start" collisionPadding={8} className="w-64 space-y-2 p-3">
              <p className="text-sm">Newer copy on the server</p>
              <Button size="sm" onClick={() => window.location.reload()}>Reload</Button>
            </PopoverContent>
          </Popover>
        ) : (
          <span className="max-w-[7rem] truncate text-xs text-muted-foreground sm:max-w-none">
            {saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved" : "Save failed"}
            {saveState === "error" ? (
              <button type="button" className="ml-2 underline" onClick={() => void flushSave(history.present)}>Retry</button>
            ) : null}
          </span>
        )}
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
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">
          <Popover>
            <PopoverTrigger asChild>
              <Button size="icon" variant="ghost" aria-label="Properties" className="size-8">
                <PanelRight className="size-[18px]" />
              </Button>
            </PopoverTrigger>
            <PopoverContent align="end" collisionPadding={8} className="w-auto max-h-[min(32rem,calc(100dvh-6rem))] max-w-[min(24rem,calc(100vw-1.5rem))] overflow-y-auto p-3">
              <StudioProperties
                page={page}
                element={selected}
                onPageChange={(patch) => apply(updatePage(doc, page.id, patch))}
                onElementChange={(patch) => {
                  if (!selected) return
                  if (selected.type === "text") {
                    patchSelectedText(patch)
                    return
                  }
                  patchElement(selected.id, patch)
                }}
                onReorder={(direction) => {
                  if (!selected) return
                  apply(reorderElement(doc, page.id, selected.id, direction))
                }}
                onLayerPatch={patchElement}
                selectedIds={selectedIds}
                onSelectIds={selectObjects}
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
                frameEdit={frameEdit}
                onFrameEdit={setFrameEdit}
                onClearFrameImage={() => {
                  if (!selected || !isPhotoFrame(selected)) return
                  patchElement(selected.id, clearFrameImage())
                  setFrameEdit(null)
                }}
                onStartCrop={() => {
                  if (selected?.type !== "image") return
                  if (isPhotoFrame(selected) && selected.src) {
                    setCrop(null)
                    setFrameEdit({
                      id: selected.id,
                      offsetX: selected.imageOffsetX ?? 0,
                      offsetY: selected.imageOffsetY ?? 0,
                      scale: selected.imageScale ?? 1,
                    })
                    return
                  }
                  setFrameEdit(null)
                  setCrop({
                    id: selected.id,
                    x: selected.cropX ?? 0,
                    y: selected.cropY ?? 0,
                    w: selected.cropWidth ?? 1,
                    h: selected.cropHeight ?? 1,
                  })
                }}
                onApplyCrop={() => {
                  if (frameEdit) {
                    patchElement(frameEdit.id, { imageOffsetX: frameEdit.offsetX, imageOffsetY: frameEdit.offsetY, imageScale: frameEdit.scale })
                    setFrameEdit(null)
                    return
                  }
                  if (!crop) return
                  patchElement(crop.id, { cropX: crop.x, cropY: crop.y, cropWidth: crop.w, cropHeight: crop.h })
                  setCrop(null)
                }}
                onCancelCrop={() => {
                  setCrop(null)
                  setFrameEdit(null)
                }}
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
        </div>
      </header>

      <div className="relative flex min-h-0 min-w-0 flex-1 overflow-hidden">
        <StudioTools
          pages={doc.pages}
          background={page.background}
          backgroundImage={page.backgroundImage}
          backgroundFit={page.backgroundFit}
          backgroundGradientFrom={page.gradientFrom}
          backgroundGradientTo={page.gradientTo}
          requestedPanel={panelRequest}
          requestedPanelNonce={panelNonce}
          uploading={isUploading}
          uploadError={uploadError}
          pageWidth={page.width}
          pageHeight={page.height}
          canEditSelection={Boolean(selected)}
          onDuplicate={duplicateSelection}
          onDelete={deleteSelection}
          onBackground={paintBackground}
          onBackgroundPreview={previewBackground}
          onBackgroundCommit={commitBackgroundGesture}
          onPickBackgroundAsset={(url) => {
            apply(updatePage(doc, page.id, { backgroundImage: url, backgroundFit: "cover" }))
            selectPage()
          }}
          onGradient={(from, to) => apply(updatePage(doc, page.id, { gradientFrom: from, gradientTo: to, backgroundImage: undefined }))}
          onGradientPreview={previewGradient}
          onGradientCommit={commitBackgroundGesture}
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
          onAdd={(element) => {
            const next = element.type === "text" ? fittedTextElement(element) : element
            apply(addElement(doc, page.id, next), next.id)
          }}
          onAddMany={(elements) => {
            let next = doc
            elements.forEach((element) => {
              next = addElement(next, page.id, element.type === "text" ? fittedTextElement(element) : element)
            })
            apply(next)
            selectObjects(elements.map((element) => element.id))
          }}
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
            clearSelection()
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
            clearSelection()
          }}
        />
        {positionOpen ? (
          <StudioPositionPanel
            page={page}
            element={selected}
            selectedIds={selectedIds}
            onClose={() => setPositionOpen(false)}
            onElementChange={(patch) => {
              if (!selected) return
              patchElement(selected.id, patch)
            }}
            onReorder={(direction) => {
              if (!selected) return
              apply(reorderElement(doc, page.id, selected.id, direction))
            }}
            onAlignPage={(edge) => {
              if (!selected || selected.locked) return
              patchElement(selected.id, alignElement(selected, page, edge))
            }}
            onSelectIds={selectObjects}
            onLayerPatch={patchElement}
            onReorderLayer={(id, index) => apply(reorderLayer(doc, page.id, id, index))}
          />
        ) : null}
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

        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#f3f4f6]">
          {pageSelected && selectedIds.length === 0 ? (
            <StudioPageToolbar
              background={page.background}
              onPaint={paintBackground}
              onPaintPreview={previewBackground}
              onPaintCommit={commitBackgroundGesture}
              onReset={() => apply(updatePage(doc, page.id, { background: "#ffffff", backgroundImage: undefined, backgroundPattern: undefined, gradientFrom: undefined, gradientTo: undefined }))}
              onOpenBackground={() => {
                setPanelRequest("background")
                setPanelNonce((value) => value + 1)
              }}
            />
          ) : null}
          <StudioCanvas
            page={page}
            zoom={zoom}
            selectedIds={selectedIds}
            pageSelected={pageSelected}
            onSelect={selectObjects}
            onSelectPage={selectPage}
            onClearSelection={clearSelection}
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
            frameEdit={frameEdit}
            onFrameEdit={setFrameEdit}
            onStartFrameEdit={(id) => {
              const target = page.elements.find((element) => element.id === id)
              if (!target || !isPhotoFrame(target) || !target.src) return
              selectObjects([id])
              setCrop(null)
              setFrameEdit({
                id,
                offsetX: target.imageOffsetX ?? 0,
                offsetY: target.imageOffsetY ?? 0,
                scale: target.imageScale ?? 1,
              })
            }}
            onDropImage={(src, point, frameId) => {
              if (!src.startsWith("https://") && !src.startsWith("data:image/")) return
              if (frameId) {
                const frame = page.elements.find((element) => element.id === frameId)
                if (frame && isPhotoFrame(frame)) {
                  patchElement(frameId, placeImageInFrame(frame, src))
                  selectObjects([frameId])
                }
                return
              }
              void (async () => {
                const size = await new Promise<{ width: number; height: number }>((resolve) => {
                  const image = new window.Image()
                  image.onload = () => resolve({ width: image.naturalWidth || 280, height: image.naturalHeight || 180 })
                  image.onerror = () => resolve({ width: 280, height: 180 })
                  image.src = src
                })
                const placed = fitImageOnPage(size.width, size.height, page.width, page.height)
                const element = createImageElement(src, {
                  ...placed,
                  x: Math.max(0, Math.min(page.width - placed.width, point.x - placed.width / 2)),
                  y: Math.max(0, Math.min(page.height - placed.height, point.y - placed.height / 2)),
                  lockRatio: true,
                })
                apply(addElement(doc, page.id, element), element.id)
              })()
            }}
            onContextMenu={(event) => {
              event.preventDefault()
              setMenuPoint({ x: event.clientX, y: event.clientY })
            }}
            textToolbar={textToolbarElement ? {
              element: textToolbarElement,
              onChange: (patch) => patchSelectedText(patch),
              onReorder: (direction) => apply(reorderElement(doc, page.id, textToolbarElement.id, direction)),
              onDuplicate: duplicateSelection,
              onDelete: deleteSelection,
              onTogglePosition: () => setPositionOpen((open) => !open),
              positionOpen,
              onPreviewAnimation: () => setAnimationPreview((value) => value + 1),
              animationPreview,
            } : null}
            objectToolbar={selected && selected.type !== "text" && selectedIds.length === 1 ? {
              element: selected,
              onChange: (patch) => patchElement(selected.id, patch),
              onDuplicate: duplicateSelection,
              onDelete: deleteSelection,
              onTogglePosition: () => setPositionOpen((open) => !open),
              positionOpen,
              onStartCrop: selected.type === "image" ? () => {
                if (isPhotoFrame(selected) && selected.src) {
                  setCrop(null)
                  setFrameEdit({
                    id: selected.id,
                    offsetX: selected.imageOffsetX ?? 0,
                    offsetY: selected.imageOffsetY ?? 0,
                    scale: selected.imageScale ?? 1,
                  })
                  return
                }
                setFrameEdit(null)
                setCrop({
                  id: selected.id,
                  x: selected.cropX ?? 0,
                  y: selected.cropY ?? 0,
                  w: selected.cropWidth ?? 1,
                  h: selected.cropHeight ?? 1,
                })
              } : undefined,
              onReplaceImage: selected.type === "image" ? () => {
                replaceId.current = selected.id
                fileRef.current?.click()
              } : undefined,
            } : null}
          />
          <div className="flex h-12 shrink-0 items-center gap-3 border-t border-black/5 bg-white px-3">
            <div className="flex shrink-0 items-center gap-1.5">
              <StudioIconButton label="Zoom out" onClick={() => setZoom((value) => Math.max(0.25, Number((value - 0.1).toFixed(2))))}>
                <ZoomOut className="size-[18px]" />
              </StudioIconButton>
              <span className="w-10 text-center text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
              <StudioIconButton label="Zoom in" onClick={() => setZoom((value) => Math.min(2, Number((value + 0.1).toFixed(2))))}>
                <ZoomIn className="size-[18px]" />
              </StudioIconButton>
              <StudioIconButton label="Fit page" onClick={() => setZoom(Math.min(1.5, Math.max(0.25, 720 / page.width)))}>
                <Maximize className="size-[18px]" />
              </StudioIconButton>
            </div>
            <StudioPages
              pages={pageThumbs}
              activeId={page.id}
              onSelect={(id) => {
                setPageId(id)
                clearSelection()
              }}
              onAdd={() => {
                const result = addPage(doc)
                apply(result.doc)
                setPageId(result.pageId)
                clearSelection()
              }}
              onDuplicate={() => {
                const result = duplicatePage(doc, page.id)
                apply(result.doc)
                setPageId(result.pageId)
                clearSelection()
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
                clearSelection()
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
              <div className="editor-scrollbar-hidden max-h-80 space-y-2 overflow-y-auto">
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
