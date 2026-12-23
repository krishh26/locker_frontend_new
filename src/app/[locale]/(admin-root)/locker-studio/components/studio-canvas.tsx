"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent } from "react"
import Konva from "konva"
import {
  Arrow,
  Ellipse,
  Group,
  Image as KonvaImage,
  Layer,
  Line,
  Rect,
  RegularPolygon,
  Shape,
  Stage,
  Star,
  Text,
  Transformer,
} from "react-konva"
import { createId, type StudioElement, type StudioGuide, type StudioPage, type TextElement } from "../lib/document"
import { clipFramePath, findFrameAt, FRAME_DRAG_TYPE, isPhotoFrame } from "../lib/frames"
import { elementsInMarquee, normalizeRect } from "../lib/selection"
import { formatTextContent } from "../lib/text-format"
import { ObjectContextToolbar } from "./studio-object-toolbar"
import { TextContextToolbar, type TextAnchor } from "./studio-text-toolbar"

type Props = {
  page: StudioPage
  zoom: number
  selectedIds: string[]
  onSelect: (ids: string[]) => void
  onChange: (id: string, patch: Partial<StudioElement>) => void
  onCommit: (patches: { id: string; x: number; y: number }[]) => void
  snap: boolean
  grid: boolean
  gridSize: number
  rulers: boolean
  showGuides: boolean
  showMargins: boolean
  onGuides: (guides: StudioPage["guides"]) => void
  crop: { id: string; x: number; y: number; w: number; h: number } | null
  onCrop: (crop: { id: string; x: number; y: number; w: number; h: number }) => void
  frameEdit?: { id: string; offsetX: number; offsetY: number; scale: number } | null
  onFrameEdit?: (edit: { id: string; offsetX: number; offsetY: number; scale: number }) => void
  onStartFrameEdit?: (id: string) => void
  onDropImage?: (src: string, point: { x: number; y: number }, frameId?: string) => void
  onContextMenu?: (event: ReactMouseEvent) => void
  textToolbar?: {
    element: TextElement
    onChange: (patch: Partial<TextElement>) => void
    onReorder: (direction: "forward" | "backward" | "front" | "back") => void
    onDuplicate: () => void
    onDelete: () => void
    onTogglePosition: () => void
    positionOpen: boolean
    onPreviewAnimation: () => void
    animationPreview: number
  } | null
  objectToolbar?: {
    element: Exclude<StudioElement, { type: "text" }>
    onChange: (patch: Partial<StudioElement>) => void
    onDuplicate: () => void
    onDelete: () => void
    onTogglePosition: () => void
    positionOpen: boolean
    onStartCrop?: () => void
    onReplaceImage?: () => void
  } | null
}

function PageBackgroundImage({ page }: { page: StudioPage }) {
  const { image } = useHtmlImage(page.backgroundImage ?? "")
  if (!image) return null
  const fit = page.backgroundFit ?? "cover"
  const naturalW = image.width || 1
  const naturalH = image.height || 1
  const scale = fit === "contain"
    ? Math.min(page.width / naturalW, page.height / naturalH)
    : fit === "fill"
      ? 0
      : Math.max(page.width / naturalW, page.height / naturalH)
  const width = fit === "fill" ? page.width : naturalW * scale
  const height = fit === "fill" ? page.height : naturalH * scale
  const x = (page.width - width) / 2
  const y = (page.height - height) / 2
  return (
    <Group listening={false} clipX={0} clipY={0} clipWidth={page.width} clipHeight={page.height}>
      <KonvaImage image={image} x={x} y={y} width={width} height={height} listening={false} />
    </Group>
  )
}

function PagePattern({ page }: { page: StudioPage }) {
  const image = useMemo(() => {
    if (!page.backgroundPattern || typeof document === "undefined") return null
    const canvas = document.createElement("canvas")
    canvas.width = 16
    canvas.height = 16
    const ctx = canvas.getContext("2d")
    if (!ctx) return null
    ctx.strokeStyle = "rgba(15,23,42,0.2)"
    ctx.fillStyle = "rgba(15,23,42,0.28)"
    if (page.backgroundPattern === "grid") ctx.strokeRect(0.5, 0.5, 15, 15)
    else if (page.backgroundPattern === "stripes") {
      ctx.beginPath()
      ctx.moveTo(0, 16)
      ctx.lineTo(16, 0)
      ctx.stroke()
    } else {
      ctx.beginPath()
      ctx.arc(3, 3, 1.6, 0, Math.PI * 2)
      ctx.fill()
    }
    return canvas
  }, [page.backgroundPattern])
  if (!image) return null
  return (
    <Rect
      x={0}
      y={0}
      width={page.width}
      height={page.height}
      listening={false}
      fillPatternImage={image as unknown as HTMLImageElement}
      fillPatternRepeat="repeat"
    />
  )
}

function useHtmlImage(src: string) {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [canFilter, setCanFilter] = useState(false)
  useEffect(() => {
    let cancelled = false
    const load = (withCors: boolean) => {
      const img = new window.Image()
      if (withCors) img.crossOrigin = "anonymous"
      img.onload = () => {
        if (cancelled) return
        setImage(img)
        setCanFilter(withCors || src.startsWith("data:"))
      }
      img.onerror = () => {
        if (cancelled) return
        if (withCors) load(false)
        else {
          setImage(null)
          setCanFilter(false)
        }
      }
      img.src = src
    }
    load(!src.startsWith("data:"))
    return () => {
      cancelled = true
    }
  }, [src])
  return { image, canFilter }
}

function StudioImageNode({
  element,
  common,
  cropPreview,
  dropTarget,
  frameEdit,
  onFrameEdit,
}: {
  element: Extract<StudioElement, { type: "image" }>
  common: Record<string, unknown>
  cropPreview?: boolean
  dropTarget?: boolean
  frameEdit?: { id: string; offsetX: number; offsetY: number; scale: number } | null
  onFrameEdit?: (edit: { id: string; offsetX: number; offsetY: number; scale: number }) => void
}) {
  const emptyFrame = Boolean(element.isFrame) && !element.src
  const { image, canFilter } = useHtmlImage(element.src)
  const imageRef = useRef<Konva.Image>(null)
  const dragStart = useRef<{ x: number; y: number; offsetX: number; offsetY: number } | null>(null)
  const cropX = cropPreview ? 0 : element.cropX ?? 0
  const cropY = cropPreview ? 0 : element.cropY ?? 0
  const cropWidth = cropPreview ? 1 : element.cropWidth ?? 1
  const cropHeight = cropPreview ? 1 : element.cropHeight ?? 1
  const editing = frameEdit?.id === element.id
  const offsetX = editing ? frameEdit.offsetX : element.imageOffsetX ?? 0
  const offsetY = editing ? frameEdit.offsetY : element.imageOffsetY ?? 0
  const scale = editing ? frameEdit.scale : element.imageScale ?? 1
  const fit = element.isFrame ? element.fit ?? "cover" : element.fit ?? "fill"
  const base = image
    ? fitBox(fit, element.width, element.height, image.naturalWidth * cropWidth, image.naturalHeight * cropHeight)
    : { x: 0, y: 0, width: element.width, height: element.height }
  const placement = {
    width: base.width * scale,
    height: base.height * scale,
    x: base.x + (base.width - base.width * scale) / 2 + offsetX,
    y: base.y + (base.height - base.height * scale) / 2 + offsetY,
  }
  const filtered = canFilter && ((element.brightness ?? 0) !== 0 || (element.contrast ?? 0) !== 0 || (element.saturation ?? 0) !== 0)

  useEffect(() => {
    const node = imageRef.current
    if (!node || !image) return
    if (filtered) node.cache()
    else node.clearCache()
    node.getLayer()?.batchDraw()
  }, [image, filtered, element.brightness, element.contrast, element.saturation, element.width, element.height, cropX, cropY, cropWidth, cropHeight])

  const shape = element.frame ?? "rect"
  const radius = shape === "circle" ? Math.min(element.width, element.height) / 2 : shape === "rounded" ? Math.max(element.cornerRadius ?? 16, 16) : element.cornerRadius ?? 0
  const stroke = dropTarget ? "#2563eb" : element.stroke
  const strokeWidth = dropTarget ? Math.max(element.strokeWidth, 3) : element.strokeWidth

  return (
    <Group {...common}>
      <Rect width={element.width} height={element.height} fill={emptyFrame ? element.fill || "#e2e8f0" : "rgba(0,0,0,0.01)"} />
      {emptyFrame ? (
        <Rect width={element.width} height={element.height} stroke="#94a3b8" dash={[6, 4]} listening={false} />
      ) : null}
      <Group
        clipFunc={(context) => {
          clipFramePath(context, shape, element.width, element.height, radius)
        }}
        listening={editing}
      >
        {image ? (
          <KonvaImage
            ref={imageRef}
            image={image}
            x={element.flipX ? placement.x + placement.width : placement.x}
            y={element.flipY ? placement.y + placement.height : placement.y}
            width={placement.width}
            height={placement.height}
            scaleX={element.flipX ? -1 : 1}
            scaleY={element.flipY ? -1 : 1}
            crop={{
              x: cropX * image.naturalWidth,
              y: cropY * image.naturalHeight,
              width: Math.max(1, cropWidth * image.naturalWidth),
              height: Math.max(1, cropHeight * image.naturalHeight),
            }}
            filters={filtered ? [Konva.Filters.Brighten, Konva.Filters.Contrast, Konva.Filters.HSL] : []}
            brightness={element.brightness ?? 0}
            contrast={(element.contrast ?? 0) * 100}
            saturation={element.saturation ?? 0}
            draggable={editing}
            listening={editing}
            onDragStart={(event) => {
              if (!editing || !frameEdit) return
              event.cancelBubble = true
              dragStart.current = { x: event.target.x(), y: event.target.y(), offsetX: frameEdit.offsetX, offsetY: frameEdit.offsetY }
            }}
            onDragMove={(event) => {
              if (!editing || !frameEdit || !onFrameEdit || !dragStart.current) return
              event.cancelBubble = true
              onFrameEdit({
                id: element.id,
                offsetX: dragStart.current.offsetX + (event.target.x() - dragStart.current.x),
                offsetY: dragStart.current.offsetY + (event.target.y() - dragStart.current.y),
                scale: frameEdit.scale,
              })
            }}
            onWheel={(event) => {
              if (!editing || !frameEdit || !onFrameEdit) return
              event.evt.preventDefault()
              event.cancelBubble = true
              const next = Math.min(4, Math.max(1, frameEdit.scale + (event.evt.deltaY > 0 ? -0.08 : 0.08)))
              onFrameEdit({ ...frameEdit, scale: next })
            }}
          />
        ) : null}
      </Group>
      {shape === "circle" || shape === "ellipse" ? (
        <Rect width={element.width} height={element.height} cornerRadius={Math.max(element.width, element.height)} stroke={strokeWidth > 0 || dropTarget ? stroke : undefined} strokeWidth={strokeWidth} listening={false} />
      ) : (
        <Rect
          width={element.width}
          height={element.height}
          cornerRadius={shape === "rounded" ? radius : 0}
          stroke={strokeWidth > 0 || dropTarget ? stroke : undefined}
          strokeWidth={strokeWidth}
          listening={false}
        />
      )}
    </Group>
  )
}

function fitBox(fit: "fill" | "contain" | "cover", frameW: number, frameH: number, sourceW: number, sourceH: number) {
  if (!sourceW || !sourceH || fit === "fill") return { x: 0, y: 0, width: frameW, height: frameH }
  const sourceAspect = sourceW / sourceH
  const frameAspect = frameW / frameH
  const cover = fit === "cover"
  const widthLimited = cover ? sourceAspect < frameAspect : sourceAspect > frameAspect
  if (widthLimited) {
    const height = frameW / sourceAspect
    return { x: 0, y: (frameH - height) / 2, width: frameW, height }
  }
  const width = frameH * sourceAspect
  return { x: (frameW - width) / 2, y: 0, width, height: frameH }
}

const PAGE_MARGIN = 40

export function StudioCanvas({ page, zoom, selectedIds, onSelect, onChange, onCommit, snap, grid, gridSize, rulers, showGuides, showMargins, onGuides, crop, onCrop, frameEdit, onFrameEdit, onStartFrameEdit, onDropImage, onContextMenu, textToolbar, objectToolbar }: Props) {
  const transformerRef = useRef<Konva.Transformer>(null)
  const stageRef = useRef<Konva.Stage>(null)
  const scrollerRef = useRef<HTMLDivElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const nodeRefs = useRef(new Map<string, Konva.Node>())
  const [textAnchor, setTextAnchor] = useState<TextAnchor | null>(null)
  const [textViewport, setTextViewport] = useState<{ left: number; top: number; right: number; bottom: number; width: number; height: number } | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [draft, setDraft] = useState("")
  const [editorBox, setEditorBox] = useState<{ left: number; top: number; width: number; height: number; fontSize: number } | null>(null)
  const [guides, setGuides] = useState<{ x: number | null; y: number | null }>({ x: null, y: null })
  const [marqueeOverlay, setMarqueeOverlay] = useState<{ left: number; top: number; width: number; height: number } | null>(null)
  const [liveGuide, setLiveGuide] = useState<StudioGuide | null>(null)
  const marqueeStart = useRef<{ x: number; y: number } | null>(null)
  const marqueeRect = useRef<{ x: number; y: number; w: number; h: number } | null>(null)
  const marqueeAdditive = useRef(false)
  const pageRef = useRef(page)
  const selectedIdsRef = useRef(selectedIds)
  const onSelectRef = useRef(onSelect)
  const zoomRef = useRef(zoom)
  pageRef.current = page
  selectedIdsRef.current = selectedIds
  onSelectRef.current = onSelect
  zoomRef.current = zoom
  const cropRef = useRef<Konva.Rect>(null)
  const cropTransformerRef = useRef<Konva.Transformer>(null)
  const [dropFrameId, setDropFrameId] = useState<string | null>(null)
  const textToolbarRef = useRef(textToolbar)
  textToolbarRef.current = textToolbar
  const toolbarTargetId = textToolbar?.element.id ?? objectToolbar?.element.id ?? null

  const measureTextToolbar = useCallback(() => {
    const scroller = scrollerRef.current
    const stage = stageRef.current
    const selected = page.elements.find((element) => element.id === toolbarTargetId)
    if (!scroller || !stage || !selected || selectedIds.length !== 1 || selectedIds[0] !== selected.id) {
      setTextAnchor(null)
      return
    }
    const node = nodeRefs.current.get(selected.id)
    if (!node) {
      setTextAnchor(null)
      return
    }
    const stageBox = stage.container().getBoundingClientRect()
    const view = scroller.getBoundingClientRect()
    const nextAnchor = {
      left: stageBox.left,
      top: stageBox.top,
      width: stageBox.width,
      height: stageBox.height,
    }
    const nextViewport = {
      left: view.left,
      top: view.top,
      right: view.right,
      bottom: view.bottom,
      width: view.width,
      height: view.height,
    }
    setTextAnchor((current) => (
      current
      && current.left === nextAnchor.left
      && current.top === nextAnchor.top
      && current.width === nextAnchor.width
      && current.height === nextAnchor.height
        ? current
        : nextAnchor
    ))
    setTextViewport((current) => (
      current
      && current.left === nextViewport.left
      && current.top === nextViewport.top
      && current.right === nextViewport.right
      && current.bottom === nextViewport.bottom
        ? current
        : nextViewport
    ))
  }, [page.elements, selectedIds, toolbarTargetId])

  useEffect(() => {
    measureTextToolbar()
    const frame = window.requestAnimationFrame(() => measureTextToolbar())
    const scroller = scrollerRef.current
    const onScroll = () => measureTextToolbar()
    scroller?.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll)
    window.addEventListener("scroll", onScroll, true)
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(onScroll)
    if (scroller) observer?.observe(scroller)
    const stageEl = stageRef.current?.container()
    if (stageEl) observer?.observe(stageEl)
    return () => {
      window.cancelAnimationFrame(frame)
      scroller?.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
      window.removeEventListener("scroll", onScroll, true)
      observer?.disconnect()
    }
  }, [measureTextToolbar, selectedIds, page.elements, zoom, editingId, toolbarTargetId, textToolbar?.positionOpen, objectToolbar?.positionOpen])

  useEffect(() => {
    const toolbar = textToolbarRef.current
    const element = toolbar?.element
    if (!element || !toolbar || !toolbar.animationPreview) return
    const animation = element.animation
    if (!animation || animation === "none") return
    const node = nodeRefs.current.get(element.id)
    if (!node) return
    const origin = { x: node.x(), y: node.y(), opacity: node.opacity(), scaleX: node.scaleX(), scaleY: node.scaleY() }
    if (animation === "fade") node.opacity(0)
    if (animation === "rise") node.y(origin.y + 24)
    if (animation === "pop") {
      node.scaleX(0.86)
      node.scaleY(0.86)
    }
    node.to({
      x: origin.x,
      y: origin.y,
      opacity: element.opacity,
      scaleX: origin.scaleX,
      scaleY: origin.scaleY,
      duration: 0.35,
      onFinish: () => {
        node.opacity(element.opacity)
        node.scaleX(1)
        node.scaleY(1)
        node.getLayer()?.batchDraw()
      },
    })
    return () => {
      node.opacity(element.opacity)
      node.x(origin.x)
      node.y(origin.y)
      node.scaleX(1)
      node.scaleY(1)
    }
  }, [textToolbar?.animationPreview])

  useEffect(() => {
    const transformer = transformerRef.current
    const node = selectedIds.length === 1 ? nodeRefs.current.get(selectedIds[0]) : null
    const nodes = selectedIds.map((id) => nodeRefs.current.get(id)).filter((item): item is Konva.Node => Boolean(item))
    if (!transformer) return
    const single = selectedIds.length === 1 ? page.elements.find((element) => element.id === selectedIds[0]) : null
    transformer.nodes(editingId || crop || frameEdit ? [] : nodes.length > 0 ? nodes : node ? [node] : [])
    transformer.keepRatio(Boolean(single?.lockRatio))
    transformer.getLayer()?.batchDraw()
    measureTextToolbar()
    if (crop && cropRef.current && cropTransformerRef.current) {
      cropTransformerRef.current.nodes([cropRef.current])
      cropTransformerRef.current.getLayer()?.batchDraw()
    }
  }, [selectedIds, editingId, page.elements, crop, frameEdit, measureTextToolbar])

  const commitTransform = (id: string, node: Konva.Node) => {
    const element = page.elements.find((item) => item.id === id)
    const scaleX = node.scaleX()
    const scaleY = node.scaleY()
    node.scaleX(1)
    node.scaleY(1)
    const width = Math.max(12, node.width() * scaleX)
    const height = Math.max(12, node.height() * scaleY)
    const origin = element ? topLeft({ ...element, width, height }, node) : { x: node.x(), y: node.y() }
    const snapped = snap ? snapPosition(origin, width, height, page, page.elements.filter((item) => item.id !== id && !item.hidden), zoom, grid ? gridSize : 0, showGuides, showMargins) : { ...origin, guideX: null as number | null, guideY: null as number | null }
    onChange(id, {
      x: snapped.x,
      y: snapped.y,
      rotation: node.rotation(),
      width,
      height,
    })
  }

  const openTextEditor = (element: Extract<StudioElement, { type: "text" }>) => {
    const node = nodeRefs.current.get(element.id)
    const stage = stageRef.current
    if (!node || !stage) return
    const box = node.getClientRect()
    const container = stage.container().getBoundingClientRect()
    setEditingId(element.id)
    setDraft(element.text)
    setEditorBox({
      left: box.x,
      top: box.y,
      width: Math.max(box.width, 40),
      height: Math.max(box.height, element.fontSize * zoom),
      fontSize: element.fontSize * zoom,
    })
    void container
  }

  const finishText = () => {
    if (editingId) onChange(editingId, { text: draft })
    setEditingId(null)
    setEditorBox(null)
  }

  const toPage = (clientX: number, clientY: number) => {
    const rect = stageRef.current?.container().getBoundingClientRect()
    if (!rect) return { x: 0, y: 0 }
    return { x: (clientX - rect.left) / zoomRef.current, y: (clientY - rect.top) / zoomRef.current }
  }

  const placeMarqueeOverlay = (rect: { x: number; y: number; w: number; h: number } | null) => {
    const stage = stageRef.current
    const wrap = wrapRef.current
    if (!rect || !stage || !wrap) {
      setMarqueeOverlay(null)
      return
    }
    const stageBox = stage.container().getBoundingClientRect()
    const wrapBox = wrap.getBoundingClientRect()
    const currentZoom = zoomRef.current
    setMarqueeOverlay({
      left: stageBox.left - wrapBox.left + rect.x * currentZoom,
      top: stageBox.top - wrapBox.top + rect.y * currentZoom,
      width: Math.max(rect.w * currentZoom, 1),
      height: Math.max(rect.h * currentZoom, 1),
    })
  }

  const emptyCanvasHit = (clientX: number, clientY: number) => {
    const stage = stageRef.current
    if (!stage) return false
    const box = stage.container().getBoundingClientRect()
    if (clientX < box.left || clientX > box.right || clientY < box.top || clientY > box.bottom) return true
    const hit = stage.getIntersection({ x: clientX - box.left, y: clientY - box.top })
    return !hit || hit.name() === "page-bg"
  }

  const beginMarquee = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    if (editingId || crop || frameEdit) return
    if (!scrollerRef.current?.contains(event.target as Node)) return
    const target = event.target as HTMLElement
    if (target.closest("textarea, input, button, select, [contenteditable='true']")) return
    if (!emptyCanvasHit(event.clientX, event.clientY)) return
    event.preventDefault()
    const start = toPage(event.clientX, event.clientY)
    marqueeStart.current = start
    marqueeAdditive.current = event.shiftKey || event.ctrlKey || event.metaKey
    const initial = { x: start.x, y: start.y, w: 0, h: 0 }
    marqueeRect.current = initial
    placeMarqueeOverlay(initial)

    const refresh = () => placeMarqueeOverlay(marqueeRect.current)
    const move = (ev: PointerEvent) => {
      if (!marqueeStart.current) return
      const point = toPage(ev.clientX, ev.clientY)
      const rect = normalizeRect(marqueeStart.current.x, marqueeStart.current.y, point.x, point.y)
      marqueeRect.current = rect
      placeMarqueeOverlay(rect)
    }
    const up = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
      window.removeEventListener("pointercancel", up)
      scrollerRef.current?.removeEventListener("scroll", refresh)
      const startPoint = marqueeStart.current
      marqueeStart.current = null
      marqueeRect.current = null
      setMarqueeOverlay(null)
      if (!startPoint) return
      const point = toPage(ev.clientX, ev.clientY)
      const rect = normalizeRect(startPoint.x, startPoint.y, point.x, point.y)
      const dragged = rect.w * zoomRef.current > 4 || rect.h * zoomRef.current > 4
      if (!dragged) {
        if (!marqueeAdditive.current) onSelectRef.current([])
        return
      }
      const ids = elementsInMarquee(pageRef.current.elements, rect).map((element) => element.id)
      onSelectRef.current(marqueeAdditive.current ? [...new Set([...selectedIdsRef.current, ...ids])] : ids)
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
    window.addEventListener("pointercancel", up)
    scrollerRef.current?.addEventListener("scroll", refresh, { passive: true })
  }

  const beginGuide = (axis: "x" | "y", event: ReactPointerEvent) => {
    event.preventDefault()
    const draftId = createId()
    const saved = page.guides ?? []
    const place = (clientX: number, clientY: number) => {
      const point = toPage(clientX, clientY)
      setLiveGuide({ id: draftId, axis, position: axis === "x" ? point.x : point.y })
    }
    place(event.clientX, event.clientY)
    const move = (ev: PointerEvent) => place(ev.clientX, ev.clientY)
    const up = (ev: PointerEvent) => {
      const point = toPage(ev.clientX, ev.clientY)
      const position = axis === "x" ? point.x : point.y
      const limit = axis === "x" ? page.width : page.height
      setLiveGuide(null)
      if (position >= -12 && position <= limit + 12) onGuides([...saved, { id: draftId, axis, position }])
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
  }

  const moveGuide = (guide: StudioGuide, event: ReactPointerEvent) => {
    event.preventDefault()
    event.stopPropagation()
    const saved = (page.guides ?? []).filter((item) => item.id !== guide.id)
    const move = (ev: PointerEvent) => {
      const point = toPage(ev.clientX, ev.clientY)
      setLiveGuide({ ...guide, position: guide.axis === "x" ? point.x : point.y })
    }
    const up = (ev: PointerEvent) => {
      const point = toPage(ev.clientX, ev.clientY)
      const position = guide.axis === "x" ? point.x : point.y
      const limit = guide.axis === "x" ? page.width : page.height
      setLiveGuide(null)
      if (position >= -12 && position <= limit + 12) onGuides([...saved, { ...guide, position }])
      else onGuides(saved)
      window.removeEventListener("pointermove", move)
      window.removeEventListener("pointerup", up)
    }
    window.addEventListener("pointermove", move)
    window.addEventListener("pointerup", up)
  }

  return (
    <div ref={scrollerRef} className="editor-scrollbar-hidden relative min-h-0 w-full flex-1 overflow-auto bg-[#eef1f4]" onPointerDown={beginMarquee}>
      <div ref={wrapRef} className="relative min-h-full min-w-full">
      <div className="mx-auto mb-8 mt-16" style={{ width: page.width * zoom + (rulers ? 24 : 0), height: page.height * zoom + (rulers ? 24 : 0) }}>
        {rulers ? (
          <div className="sticky top-0 z-20 flex h-6 bg-muted">
            <div className="w-6 shrink-0 border-b border-r" />
            <button type="button" aria-label="Drag down to add a horizontal guide" className="relative h-6 flex-1 cursor-ns-resize border-b" onPointerDown={(event) => beginGuide("y", event)}>
              <RulerTicks length={page.width} zoom={zoom} />
            </button>
          </div>
        ) : null}
        <div className="flex">
          {rulers ? (
            <button type="button" aria-label="Drag right to add a vertical guide" className="sticky left-0 z-20 w-6 shrink-0 cursor-ew-resize border-r bg-muted" style={{ height: page.height * zoom }} onPointerDown={(event) => beginGuide("x", event)}>
              <RulerTicks length={page.height} zoom={zoom} vertical />
            </button>
          ) : null}
      <div
        className="relative border border-black/[0.06] bg-white shadow-[0_12px_40px_rgba(15,23,42,0.08)]"
        style={{ width: page.width * zoom, height: page.height * zoom }}
        onContextMenu={onContextMenu}
        onDragOver={(event) => {
          if (!onDropImage) return
          event.preventDefault()
          const stage = stageRef.current
          if (!stage) return
          const box = stage.container().getBoundingClientRect()
          const point = { x: (event.clientX - box.left) / zoom, y: (event.clientY - box.top) / zoom }
          setDropFrameId(findFrameAt(page.elements, point.x, point.y)?.id ?? null)
        }}
        onDragLeave={() => setDropFrameId(null)}
        onDrop={(event) => {
          if (!onDropImage) return
          event.preventDefault()
          const src = event.dataTransfer.getData(FRAME_DRAG_TYPE) || event.dataTransfer.getData("text/plain")
          setDropFrameId(null)
          if (!src) return
          const stage = stageRef.current
          if (!stage) return
          const box = stage.container().getBoundingClientRect()
          const point = { x: (event.clientX - box.left) / zoom, y: (event.clientY - box.top) / zoom }
          const frame = findFrameAt(page.elements, point.x, point.y)
          onDropImage(src, point, frame?.id)
        }}
      >
        <Stage
          ref={stageRef}
          width={page.width * zoom}
          height={page.height * zoom}
          scaleX={zoom}
          scaleY={zoom}
        >
          <Layer>
            <Rect
              name="page-bg"
              x={0}
              y={0}
              width={page.width}
              height={page.height}
              fill={page.background}
              listening
            />
            {page.gradientFrom && page.gradientTo ? (
              <Rect
                x={0}
                y={0}
                width={page.width}
                height={page.height}
                listening={false}
                fillLinearGradientStartPoint={{ x: 0, y: 0 }}
                fillLinearGradientEndPoint={{ x: page.width, y: page.height }}
                fillLinearGradientColorStops={[0, page.gradientFrom, 1, page.gradientTo]}
              />
            ) : null}
            {page.backgroundImage ? <PageBackgroundImage page={page} /> : null}
            {page.backgroundPattern ? <PagePattern page={page} /> : null}
            {page.elements.map((element) => {
              const common = {
                id: element.id,
                ref: (node: Konva.Node | null) => {
                  if (node) nodeRefs.current.set(element.id, node)
                  else nodeRefs.current.delete(element.id)
                },
                x: element.x,
                y: element.y,
                width: element.width,
                height: element.height,
                rotation: element.rotation,
                opacity: element.hidden ? 0 : editingId === element.id ? 0 : element.opacity,
                visible: !element.hidden,
                draggable: editingId !== element.id && !element.locked && crop?.id !== element.id && frameEdit?.id !== element.id,
                onMouseDown: (event: Konva.KonvaEventObject<MouseEvent>) => {
                  event.cancelBubble = true
                  if (event.evt.shiftKey || event.evt.ctrlKey || event.evt.metaKey) {
                    onSelect(selectedIds.includes(element.id) ? selectedIds.filter((id) => id !== element.id) : [...selectedIds, element.id])
                    return
                  }
                  if (selectedIds.includes(element.id)) return
                  if (element.groupId) {
                    onSelect(page.elements.filter((item) => item.groupId === element.groupId).map((item) => item.id))
                    return
                  }
                  onSelect([element.id])
                },
                onTap: () => onSelect(element.groupId ? page.elements.filter((item) => item.groupId === element.groupId).map((item) => item.id) : [element.id]),
                onDragMove: (event: Konva.KonvaEventObject<DragEvent>) => {
                  const moved = topLeft(element, event.target)
                  const others = page.elements.filter((item) => item.id !== element.id && !item.hidden)
                  const snapped = snap ? snapPosition(moved, element.width, element.height, page, others, zoom, grid ? gridSize : 0, showGuides, showMargins) : { ...moved, guideX: null as number | null, guideY: null as number | null }
                  placeNode(element, event.target, snapped.x, snapped.y)
                  const dx = snapped.x - element.x
                  const dy = snapped.y - element.y
                  const peers = page.elements.filter((item) => item.id !== element.id && (selectedIds.includes(item.id) || (element.groupId && item.groupId === element.groupId)))
                  peers.forEach((peer) => {
                    const node = nodeRefs.current.get(peer.id)
                    if (node) placeNode(peer, node, peer.x + dx, peer.y + dy)
                  })
                  setGuides({ x: snapped.guideX, y: snapped.guideY })
                  measureTextToolbar()
                },
                onDragEnd: (event: Konva.KonvaEventObject<DragEvent>) => {
                  const moved = topLeft(element, event.target)
                  const dx = moved.x - element.x
                  const dy = moved.y - element.y
                  const peers = page.elements.filter((item) => selectedIds.includes(item.id) || item.id === element.id || (element.groupId && item.groupId === element.groupId))
                  onCommit(peers.filter((item) => !item.locked).map((item) => ({ id: item.id, x: item.x + dx, y: item.y + dy })))
                  setGuides({ x: null, y: null })
                },
                onTransform: () => measureTextToolbar(),
                onTransformEnd: (event: Konva.KonvaEventObject<Event>) => {
                  commitTransform(element.id, event.target)
                  measureTextToolbar()
                },
              }

              if (element.type === "text") {
                const decoration = [element.underline ? "underline" : "", element.strikethrough ? "line-through" : ""].filter(Boolean).join(" ")
                return (
                  <Group
                    key={element.id}
                    {...common}
                    onDblClick={() => openTextEditor(element)}
                    onDblTap={() => openTextEditor(element)}
                  >
                    <Rect
                      width={element.width}
                      height={element.height}
                      fill={element.background || "transparent"}
                      cornerRadius={element.cornerRadius ?? 0}
                    />
                    <Text
                      width={element.width}
                      height={element.height}
                      text={formatTextContent(element)}
                      fontSize={element.fontSize}
                      fontFamily={element.fontFamily}
                      fontStyle={element.fontStyle === "normal" ? "normal" : element.fontStyle}
                      textDecoration={decoration}
                      align={element.align === "justify" ? "justify" : element.align}
                      verticalAlign={element.verticalAlign ?? "top"}
                      wrap={element.wrap === "none" ? "none" : "word"}
                      padding={element.padding ?? 0}
                      lineHeight={element.lineHeight ?? 1}
                      letterSpacing={element.letterSpacing ?? 0}
                      fill={element.fill}
                      stroke={element.strokeWidth > 0 ? element.stroke : undefined}
                      strokeWidth={element.strokeWidth}
                      shadowColor={element.shadowColor}
                      shadowBlur={element.shadowBlur ?? 0}
                      shadowOffsetX={element.shadowOffsetX ?? 0}
                      shadowOffsetY={element.shadowOffsetY ?? 0}
                      shadowEnabled={Boolean(element.shadowBlur)}
                    />
                  </Group>
                )
              }

              if (element.type === "image") {
                return (
                  <StudioImageNode
                    key={element.id}
                    element={element}
                    common={{
                      ...common,
                      onDblClick: () => {
                        if (isPhotoFrame(element) && element.src) onStartFrameEdit?.(element.id)
                      },
                      onDblTap: () => {
                        if (isPhotoFrame(element) && element.src) onStartFrameEdit?.(element.id)
                      },
                    }}
                    cropPreview={crop?.id === element.id}
                    dropTarget={dropFrameId === element.id}
                    frameEdit={frameEdit}
                    onFrameEdit={onFrameEdit}
                  />
                )
              }

              if (element.shape === "ellipse") {
                return (
                  <Ellipse
                    key={element.id}
                    {...common}
                    x={element.x + element.width / 2}
                    y={element.y + element.height / 2}
                    radiusX={element.width / 2}
                    radiusY={element.height / 2}
                    offsetX={0}
                    offsetY={0}
                    fill={element.fill}
                    stroke={element.stroke}
                    strokeWidth={element.strokeWidth}
                    onTransformEnd={(event) => {
                      const node = event.target
                      const scaleX = node.scaleX()
                      const scaleY = node.scaleY()
                      node.scaleX(1)
                      node.scaleY(1)
                      const width = Math.max(12, element.width * scaleX)
                      const height = Math.max(12, element.height * scaleY)
                      onChange(element.id, {
                        x: node.x() - width / 2,
                        y: node.y() - height / 2,
                        width,
                        height,
                        rotation: node.rotation(),
                      })
                    }}
                  />
                )
              }

              if (element.shape === "line" || element.shape === "arrow") {
                const Node = element.shape === "arrow" ? Arrow : Line
                const dash = element.dash === "dashed" ? [14, 8] : element.dash === "dotted" ? [2, 8] : undefined
                return (
                  <Node
                    key={element.id}
                    {...common}
                    x={element.x + element.width / 2}
                    y={element.y + element.height / 2}
                    offsetX={element.width / 2}
                    offsetY={element.height / 2}
                    points={[0, element.height / 2, element.width, element.height / 2]}
                    stroke={element.stroke || element.fill}
                    strokeWidth={Math.max(element.strokeWidth, 2)}
                    fill={element.fill}
                    dash={dash}
                    lineCap={element.dash === "dotted" ? "round" : "butt"}
                    pointerLength={element.shape === "arrow" ? Math.max(16, element.strokeWidth * 2) : 0}
                    pointerWidth={element.shape === "arrow" ? Math.max(16, element.strokeWidth * 2) : 0}
                  />
                )
              }

              if (element.shape === "polygon" || element.shape === "triangle") {
                return (
                  <RegularPolygon
                    key={element.id}
                    {...common}
                    x={element.x + element.width / 2}
                    y={element.y + element.height / 2}
                    sides={element.shape === "triangle" ? 3 : Math.max(3, element.sides ?? 5)}
                    radius={Math.min(element.width, element.height) / 2}
                    fill={element.fill}
                    stroke={element.stroke}
                    strokeWidth={element.strokeWidth}
                  />
                )
              }

              if (element.shape === "star") {
                const outer = Math.min(element.width, element.height) / 2
                return (
                  <Star
                    key={element.id}
                    {...common}
                    x={element.x + element.width / 2}
                    y={element.y + element.height / 2}
                    numPoints={Math.max(3, element.starPoints ?? 5)}
                    innerRadius={outer / 2.2}
                    outerRadius={outer}
                    fill={element.fill}
                    stroke={element.stroke}
                    strokeWidth={element.strokeWidth}
                  />
                )
              }

              if (element.shape === "bubble" || element.shape === "cloud") {
                return (
                  <Shape
                    key={element.id}
                    {...common}
                    fill={element.fill}
                    stroke={element.stroke}
                    strokeWidth={element.strokeWidth}
                    sceneFunc={(context, shape) => {
                      drawOrganic(context, element.width, element.height, element.shape === "cloud" ? "cloud" : element.variant ?? 0)
                      context.fillStrokeShape(shape)
                    }}
                  />
                )
              }

              return (
                <Rect
                  key={element.id}
                  {...common}
                  fill={element.fill}
                  stroke={element.stroke}
                  strokeWidth={element.strokeWidth}
                  cornerRadius={element.cornerRadius}
                />
              )
            })}
            {crop ? (() => {
              const target = page.elements.find((element) => element.id === crop.id && element.type === "image")
              if (!target) return null
              return (
                <Rect
                  ref={cropRef}
                  x={target.x + crop.x * target.width}
                  y={target.y + crop.y * target.height}
                  width={Math.max(12, crop.w * target.width)}
                  height={Math.max(12, crop.h * target.height)}
                  stroke="#2563eb"
                  dash={[4, 4]}
                  draggable
                  onDragEnd={(event) => {
                    onCrop({
                      id: crop.id,
                      x: Math.min(0.9, Math.max(0, (event.target.x() - target.x) / target.width)),
                      y: Math.min(0.9, Math.max(0, (event.target.y() - target.y) / target.height)),
                      w: crop.w,
                      h: crop.h,
                    })
                  }}
                  onTransformEnd={(event) => {
                    const node = event.target
                    const scaleX = node.scaleX()
                    const scaleY = node.scaleY()
                    node.scaleX(1)
                    node.scaleY(1)
                    onCrop({
                      id: crop.id,
                      x: Math.min(0.9, Math.max(0, (node.x() - target.x) / target.width)),
                      y: Math.min(0.9, Math.max(0, (node.y() - target.y) / target.height)),
                      w: Math.min(1, Math.max(0.05, (node.width() * scaleX) / target.width)),
                      h: Math.min(1, Math.max(0.05, (node.height() * scaleY) / target.height)),
                    })
                  }}
                />
              )
            })() : null}
            {guides.x !== null ? <Line points={[guides.x, 0, guides.x, page.height]} stroke="#7c3aed" strokeWidth={1 / zoom} listening={false} /> : null}
            {guides.y !== null ? <Line points={[0, guides.y, page.width, guides.y]} stroke="#7c3aed" strokeWidth={1 / zoom} listening={false} /> : null}
            {selectedIds.length > 1 ? selectedIds.map((id) => {
              const element = page.elements.find((item) => item.id === id)
              if (!element || element.hidden) return null
              const centered = centeredShape(element)
              return (
                <Rect
                  key={`selection-${id}`}
                  x={centered ? element.x + element.width / 2 : element.x}
                  y={centered ? element.y + element.height / 2 : element.y}
                  offsetX={centered ? element.width / 2 : 0}
                  offsetY={centered ? element.height / 2 : 0}
                  width={element.width}
                  height={element.height}
                  rotation={element.rotation}
                  stroke="#8b3dff"
                  strokeWidth={1.5 / zoom}
                  listening={false}
                />
              )
            }) : null}
            {crop ? <Transformer ref={cropTransformerRef} rotateEnabled={false} /> : null}
            <Transformer
              ref={transformerRef}
              rotateEnabled
              borderStroke="#8b3dff"
              anchorStroke="#8b3dff"
              anchorFill="#ffffff"
              anchorSize={8}
              enabledAnchors={[
                "top-left",
                "top-right",
                "bottom-left",
                "bottom-right",
                "middle-left",
                "middle-right",
                "top-center",
                "bottom-center",
              ]}
              boundBoxFunc={(oldBox, newBox) => {
                if (newBox.width < 12 || newBox.height < 12) return oldBox
                return newBox
              }}
            />
          </Layer>
        </Stage>
        {editingId && editorBox ? (
          <textarea
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onBlur={finishText}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                setEditingId(null)
                setEditorBox(null)
              }
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) finishText()
            }}
            className="absolute z-10 resize-none border border-primary bg-transparent p-0 text-foreground outline-none"
            style={{
              left: editorBox.left,
              top: editorBox.top,
              width: editorBox.width,
              height: editorBox.height,
              fontSize: editorBox.fontSize,
              lineHeight: 1.2,
            }}
          />
        ) : null}
        {grid ? (
          <svg className="pointer-events-none absolute inset-0" width={page.width * zoom} height={page.height * zoom} aria-hidden>
            {Array.from({ length: Math.floor(page.width / gridSize) }, (_, index) => (index + 1) * gridSize).map((mark) => (
              <line key={`vx-${mark}`} x1={mark * zoom} y1={0} x2={mark * zoom} y2={page.height * zoom} stroke="rgba(15,23,42,0.12)" />
            ))}
            {Array.from({ length: Math.floor(page.height / gridSize) }, (_, index) => (index + 1) * gridSize).map((mark) => (
              <line key={`hy-${mark}`} x1={0} y1={mark * zoom} x2={page.width * zoom} y2={mark * zoom} stroke="rgba(15,23,42,0.12)" />
            ))}
          </svg>
        ) : null}
        {showMargins ? (
          <div className="pointer-events-none absolute border border-dashed border-sky-500/70" style={{ left: PAGE_MARGIN * zoom, top: PAGE_MARGIN * zoom, width: (page.width - PAGE_MARGIN * 2) * zoom, height: (page.height - PAGE_MARGIN * 2) * zoom }} />
        ) : null}
        {showGuides ? [...(page.guides ?? []).filter((guide) => guide.id !== liveGuide?.id), ...(liveGuide ? [liveGuide] : [])].map((guide) => (
          <button
            key={guide.id}
            type="button"
            aria-label={guide.axis === "x" ? "Vertical guide" : "Horizontal guide"}
            title="Drag to move. Drag off the page to remove."
            className="absolute z-10 bg-pink-500"
            style={guide.axis === "x"
              ? { left: guide.position * zoom - 1, top: 0, width: 2, height: "100%", cursor: "ew-resize" }
              : { top: guide.position * zoom - 1, left: 0, height: 2, width: "100%", cursor: "ns-resize" }}
            onPointerDown={(event) => moveGuide(guide, event)}
            onDoubleClick={() => onGuides((page.guides ?? []).filter((item) => item.id !== guide.id))}
          />
        )) : null}
      </div>
        </div>
      </div>
      {marqueeOverlay ? (
        <div
          className="pointer-events-none absolute z-[15] border border-[#8b3dff] bg-[#8b3dff]/15"
          style={{
            left: marqueeOverlay.left,
            top: marqueeOverlay.top,
            width: marqueeOverlay.width,
            height: marqueeOverlay.height,
          }}
        />
      ) : null}
      </div>
      {textToolbar && textAnchor ? (
        <TextContextToolbar
          element={textToolbar.element}
          anchor={textAnchor}
          viewport={textViewport}
          onChange={textToolbar.onChange}
          onReorder={textToolbar.onReorder}
          onDuplicate={textToolbar.onDuplicate}
          onDelete={textToolbar.onDelete}
          onTogglePosition={textToolbar.onTogglePosition}
          positionOpen={textToolbar.positionOpen}
          onPreviewAnimation={textToolbar.onPreviewAnimation}
        />
      ) : null}
      {objectToolbar && textAnchor && !textToolbar ? (
        <ObjectContextToolbar
          element={objectToolbar.element}
          anchor={textAnchor}
          viewport={textViewport}
          onChange={objectToolbar.onChange}
          onDuplicate={objectToolbar.onDuplicate}
          onDelete={objectToolbar.onDelete}
          onTogglePosition={objectToolbar.onTogglePosition}
          positionOpen={objectToolbar.positionOpen}
          onStartCrop={objectToolbar.onStartCrop}
          onReplaceImage={objectToolbar.onReplaceImage}
        />
      ) : null}
    </div>
  )
}

function RulerTicks({ length, zoom, vertical = false }: { length: number; zoom: number; vertical?: boolean }) {
  const step = zoom < 0.45 ? 100 : 50
  const marks = Array.from({ length: Math.floor(length / step) + 1 }, (_, index) => index * step)
  return (
    <div className="relative h-full w-full text-[9px] text-muted-foreground">
      {marks.map((mark) => (
        <span
          key={mark}
          className="absolute"
          style={vertical ? { top: mark * zoom, left: 2 } : { left: mark * zoom, top: 0 }}
        >
          {vertical ? <span className="block h-2 w-px bg-foreground/50" /> : <span className="block h-2 w-px bg-foreground/50" />}
          <span className={vertical ? "block origin-top-left" : undefined}>{mark}</span>
        </span>
      ))}
    </div>
  )
}

type DrawContext = {
  beginPath: () => void
  moveTo: (x: number, y: number) => void
  lineTo: (x: number, y: number) => void
  arc: (x: number, y: number, radius: number, start: number, end: number) => void
  closePath: () => void
  ellipse?: (x: number, y: number, rx: number, ry: number, rotation: number, start: number, end: number) => void
}

function centeredShape(element: StudioElement) {
  return element.type === "shape" && ["ellipse", "triangle", "polygon", "star", "line", "arrow"].includes(element.shape)
}

function topLeft(element: StudioElement, node: Konva.Node) {
  return centeredShape(element)
    ? { x: node.x() - element.width / 2, y: node.y() - element.height / 2 }
    : { x: node.x(), y: node.y() }
}

function placeNode(element: StudioElement, node: Konva.Node, x: number, y: number) {
  if (centeredShape(element)) node.position({ x: x + element.width / 2, y: y + element.height / 2 })
  else node.position({ x, y })
}

function snapPosition(
  origin: { x: number; y: number },
  width: number,
  height: number,
  page: StudioPage,
  others: StudioElement[],
  zoom: number,
  gridSize: number,
  showGuides: boolean,
  showMargins: boolean,
) {
  const xs = [0, page.width / 2, page.width]
  const ys = [0, page.height / 2, page.height]
  if (showMargins) {
    xs.push(PAGE_MARGIN, page.width - PAGE_MARGIN)
    ys.push(PAGE_MARGIN, page.height - PAGE_MARGIN)
  }
  if (showGuides) {
    page.guides?.forEach((guide) => {
      if (guide.axis === "x") xs.push(guide.position)
      else ys.push(guide.position)
    })
  }
  if (gridSize > 0) {
    for (let mark = 0; mark <= page.width; mark += gridSize) xs.push(mark)
    for (let mark = 0; mark <= page.height; mark += gridSize) ys.push(mark)
  }
  others.forEach((item) => {
    xs.push(item.x, item.x + item.width / 2, item.x + item.width)
    ys.push(item.y, item.y + item.height / 2, item.y + item.height)
  })
  const threshold = Math.max(3, 8 / zoom)
  let x = origin.x
  let y = origin.y
  let guideX: number | null = null
  let guideY: number | null = null
  let bestX = threshold + 1
  let bestY = threshold + 1
  ;[origin.x, origin.x + width / 2, origin.x + width].forEach((anchor) => {
    xs.forEach((target) => {
      const distance = Math.abs(anchor - target)
      if (distance <= threshold && distance < bestX) {
        bestX = distance
        x = origin.x + (target - anchor)
        guideX = target
      }
    })
  })
  ;[origin.y, origin.y + height / 2, origin.y + height].forEach((anchor) => {
    ys.forEach((target) => {
      const distance = Math.abs(anchor - target)
      if (distance <= threshold && distance < bestY) {
        bestY = distance
        y = origin.y + (target - anchor)
        guideY = target
      }
    })
  })
  return { x, y, guideX, guideY }
}

function drawOrganic(context: DrawContext, width: number, height: number, kind: number | "cloud") {
  context.beginPath()
  if (kind === "cloud") {
    const bumps = [0.2, 0.38, 0.55, 0.72, 0.86]
    bumps.forEach((at, index) => {
      context.arc(width * at, height * 0.48, height * (index % 2 === 0 ? 0.28 : 0.22), Math.PI, 0)
    })
    context.lineTo(width * 0.92, height * 0.78)
    context.lineTo(width * 0.12, height * 0.78)
    context.closePath()
    return
  }
  if (kind === 2) {
    context.arc(width * 0.5, height * 0.38, Math.min(width, height) * 0.32, 0, Math.PI * 2)
    context.moveTo(width * 0.32, height * 0.66)
    context.arc(width * 0.28, height * 0.74, width * 0.08, 0, Math.PI * 2)
    context.moveTo(width * 0.2, height * 0.86)
    context.arc(width * 0.16, height * 0.9, width * 0.045, 0, Math.PI * 2)
    return
  }
  if (kind === 3 && context.ellipse) {
    context.ellipse(width / 2, height * 0.4, width / 2, height * 0.32, 0, 0, Math.PI * 2)
  } else if (kind === 1) {
    context.arc(width / 2, height * 0.38, Math.min(width, height) * 0.34, 0, Math.PI * 2)
  } else {
    context.moveTo(12, 0)
    context.lineTo(width - 12, 0)
    context.lineTo(width, 12)
    context.lineTo(width, height * 0.62)
    context.lineTo(width - 12, height * 0.74)
    context.lineTo(width * 0.42, height * 0.74)
    context.lineTo(width * 0.18, height)
    context.lineTo(width * 0.28, height * 0.74)
    context.lineTo(12, height * 0.74)
    context.lineTo(0, height * 0.62)
    context.lineTo(0, 12)
    context.closePath()
    return
  }
  context.moveTo(width * 0.28, height * 0.68)
  context.lineTo(width * 0.18, height)
  context.lineTo(width * 0.46, height * 0.68)
}

