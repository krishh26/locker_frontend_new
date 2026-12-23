"use client"

import { Copy, Crop, FlipHorizontal, FlipVertical, ImagePlus, Layers, Trash2 } from "lucide-react"
import type { ImageElement, ShapeElement, StudioElement } from "../lib/document"
import { StudioColorPicker } from "./studio-color-picker"
import { FloatingToolbarFrame, type ToolbarAnchor, type ToolbarViewport } from "./studio-floating-toolbar"
import { StudioIconButton } from "./studio-icon-button"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

type Props = {
  element: Exclude<StudioElement, { type: "text" }>
  anchor: ToolbarAnchor | null
  viewport: ToolbarViewport | null
  onChange: (patch: Partial<StudioElement>) => void
  onDuplicate: () => void
  onDelete: () => void
  onTogglePosition: () => void
  positionOpen: boolean
  onStartCrop?: () => void
  onReplaceImage?: () => void
}

export function ObjectContextToolbar({
  element,
  anchor,
  viewport,
  onChange,
  onDuplicate,
  onDelete,
  onTogglePosition,
  positionOpen,
  onStartCrop,
  onReplaceImage,
}: Props) {
  const image = element.type === "image" ? element as ImageElement : null
  const shape = element.type === "shape" ? element as ShapeElement : null

  return (
    <FloatingToolbarFrame anchor={anchor} viewport={viewport} measureKey={element.id}>
      <div
        role="toolbar"
        aria-label={image ? "Image formatting" : "Object formatting"}
        data-studio-object-toolbar=""
        className="pointer-events-auto flex w-max max-w-full items-center gap-0.5 overflow-x-auto rounded-lg border bg-background/95 p-1 shadow-lg backdrop-blur"
        onPointerDown={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {shape || element.type !== "image" ? (
          <StudioColorPicker value={element.fill} onChange={(fill) => onChange({ fill })} />
        ) : null}
        <StudioColorPicker value={element.stroke} onChange={(stroke) => onChange({ stroke })} />
        <Separator orientation="vertical" className="mx-0.5 h-6" />
        {image ? (
          <>
            <Button type="button" variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => onChange({ fit: image.fit === "cover" ? "contain" : image.fit === "contain" ? "fill" : "cover" })}>
              {image.fit ?? "fill"}
            </Button>
            <Button type="button" variant="ghost" size="sm" className="h-8 px-2 text-xs" onClick={() => onChange({ frame: image.frame === "circle" ? "rect" : image.frame === "rounded" ? "circle" : "rounded" })}>
              {image.frame ?? "rect"}
            </Button>
            <StudioIconButton label="Flip horizontal" onClick={() => onChange({ flipX: !image.flipX })}>
              <FlipHorizontal className="size-[18px]" />
            </StudioIconButton>
            <StudioIconButton label="Flip vertical" onClick={() => onChange({ flipY: !image.flipY })}>
              <FlipVertical className="size-[18px]" />
            </StudioIconButton>
            {onStartCrop ? (
              <StudioIconButton label="Crop image" onClick={onStartCrop}>
                <Crop className="size-[18px]" />
              </StudioIconButton>
            ) : null}
            {onReplaceImage ? (
              <StudioIconButton label="Replace image" onClick={onReplaceImage}>
                <ImagePlus className="size-[18px]" />
              </StudioIconButton>
            ) : null}
          </>
        ) : null}
        {shape ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-xs"
            onClick={() => onChange({ strokeWidth: element.strokeWidth > 0 ? 0 : 2 })}
          >
            {element.strokeWidth > 0 ? "No border" : "Border"}
          </Button>
        ) : null}
        <StudioIconButton label="Position" variant={positionOpen ? "secondary" : "ghost"} aria-pressed={positionOpen} onClick={onTogglePosition}>
          <Layers className="size-[18px]" />
        </StudioIconButton>
        <StudioIconButton label="Duplicate object" onClick={onDuplicate}>
          <Copy className="size-[18px]" />
        </StudioIconButton>
        <StudioIconButton label="Delete object" onClick={onDelete}>
          <Trash2 className="size-[18px]" />
        </StudioIconButton>
      </div>
    </FloatingToolbarFrame>
  )
}
