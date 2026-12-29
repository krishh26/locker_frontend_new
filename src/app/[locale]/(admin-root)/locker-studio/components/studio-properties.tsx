"use client"

import { Eye, EyeOff, Lock, Unlock } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { StudioIconButton } from "./studio-icon-button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PAGE_PRESETS, alignElement, type StudioElement, type StudioPage, type TextAlign } from "../lib/document"
import { cn } from "@/lib/utils"
import { StudioFontSelect } from "./studio-font-select"
import { HexColorInput } from "./studio-color-picker"

type Props = {
  page: StudioPage
  element: StudioElement | null
  onPageChange: (patch: Partial<Pick<StudioPage, "name" | "background" | "width" | "height">>) => void
  onElementChange: (patch: Partial<StudioElement>) => void
  onReorder: (direction: "forward" | "backward" | "front" | "back") => void
  onLayerPatch: (id: string, patch: Partial<StudioElement>) => void
  selectedIds: string[]
  onSelectIds: (ids: string[]) => void
  onAlign: (edge: "left" | "center" | "right" | "top" | "middle" | "bottom") => void
  onDistribute: (axis: "horizontal" | "vertical") => void
  onGroup: () => void
  onUngroup: () => void
  onReorderLayer: (id: string, index: number) => void
  onDuplicateLayer: (id: string) => void
  onDeleteLayer: (id: string) => void
  crop: { id: string; x: number; y: number; w: number; h: number } | null
  frameEdit?: { id: string; offsetX: number; offsetY: number; scale: number } | null
  onFrameEdit?: (edit: { id: string; offsetX: number; offsetY: number; scale: number }) => void
  onStartCrop: () => void
  onApplyCrop: () => void
  onCancelCrop: () => void
  onReplaceImage: () => void
  onClearFrameImage?: () => void
}

function NumberField({
  label,
  value,
  onChange,
}: {
  label: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <label className="space-y-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <Input
        type="number"
        value={Number.isFinite(value) ? Math.round(value * 10) / 10 : 0}
        onChange={(event) => {
          const next = Number(event.target.value)
          if (Number.isFinite(next)) onChange(next)
        }}
        className="h-8"
      />
    </label>
  )
}

export function StudioProperties({ page, element, onPageChange, onElementChange, onReorder, onLayerPatch, selectedIds, onSelectIds, onAlign, onDistribute, onGroup, onUngroup, onReorderLayer, onDuplicateLayer, onDeleteLayer, crop, frameEdit, onFrameEdit, onStartCrop, onApplyCrop, onCancelCrop, onReplaceImage, onClearFrameImage }: Props) {
  const [recentColors, setRecentColors] = useState<string[]>([])
  const remember = (color: string) => {
    setRecentColors((current) => [color, ...current.filter((item) => item !== color)].slice(0, 8))
  }
  return (
    <div className="editor-scrollbar-hidden max-h-[min(70vh,640px)] w-[min(18rem,calc(100vw-2.5rem))] overflow-y-auto pr-1">
      <h2 className="text-sm font-semibold">Properties</h2>
      <div className="mt-4 space-y-3">
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">Page name</span>
          <Input value={page.name} onChange={(event) => onPageChange({ name: event.target.value })} className="h-8" />
        </label>
        <label className="space-y-1">
          <span className="text-xs text-muted-foreground">Page size</span>
          <Select
            value={PAGE_PRESETS.find((preset) => preset.width === page.width && preset.height === page.height)?.id ?? "a4-portrait"}
            onValueChange={(id) => {
              const preset = PAGE_PRESETS.find((item) => item.id === id)
              if (preset) onPageChange({ width: preset.width, height: preset.height })
            }}
          >
            <SelectTrigger className="h-8">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAGE_PRESETS.map((preset) => (
                <SelectItem key={preset.id} value={preset.id}>{preset.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
        <label className="flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">Page background</span>
          <Input
            type="color"
            value={page.background}
            onChange={(event) => {
              const next = event.target.value
              if (/^#[0-9a-fA-F]{6}$/.test(next)) onPageChange({ background: next.toLowerCase() })
            }}
            className="h-8 w-14 p-1"
          />
        </label>
      </div>

      {selectedIds.length > 1 ? (
        <div className="mt-4 space-y-2">
          <p className="text-xs font-semibold uppercase text-muted-foreground">{selectedIds.length} selected</p>
          <div className="grid grid-cols-3 gap-1">
            {(["left", "center", "right", "top", "middle", "bottom"] as const).map((edge) => (
              <Button key={edge} variant="outline" size="sm" onClick={() => onAlign(edge)}>{edge}</Button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-1">
            <Button variant="outline" size="sm" disabled={selectedIds.length < 3} onClick={() => onDistribute("horizontal")}>Distribute H</Button>
            <Button variant="outline" size="sm" disabled={selectedIds.length < 3} onClick={() => onDistribute("vertical")}>Distribute V</Button>
            <Button variant="outline" size="sm" onClick={onGroup}>Group</Button>
            <Button variant="outline" size="sm" onClick={onUngroup}>Ungroup</Button>
          </div>
        </div>
      ) : null}

      {!element ? (
        <p className="mt-6 text-sm text-muted-foreground">Select an object to edit it. Positions stay in page coordinates, so zoom does not change them.</p>
      ) : (
        <div className="mt-6 space-y-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{element.type}</p>
          {element.type === "text" ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Text</p>
              <div className="grid grid-cols-3 gap-1">
                <Button variant="outline" size="sm" onClick={() => onElementChange({ text: element.text || "Heading", fontSize: 40, fontStyle: "bold", width: Math.max(element.width, 320), height: Math.max(element.height, 64) })}>Heading</Button>
                <Button variant="outline" size="sm" onClick={() => onElementChange({ text: element.text || "Subheading", fontSize: 24, fontStyle: "bold" })}>Subheading</Button>
                <Button variant="outline" size="sm" onClick={() => onElementChange({ text: element.text || "Body text", fontSize: 16, fontStyle: "normal" })}>Body</Button>
              </div>
              <Label htmlFor="studio-text">Content</Label>
              <textarea
                id="studio-text"
                value={element.text}
                onChange={(event) => onElementChange({ text: event.target.value })}
                className="min-h-20 w-full rounded-md border bg-background px-3 py-2 text-sm"
              />
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Font</span>
                <StudioFontSelect value={element.fontFamily} onChange={(fontFamily) => onElementChange({ fontFamily })} />
              </label>
              <div className="flex items-end gap-1">
                <NumberField label="Font size" value={element.fontSize} onChange={(fontSize) => onElementChange({ fontSize: Math.max(1, fontSize) })} />
                <Button variant="outline" size="sm" aria-label="Decrease font size" onClick={() => onElementChange({ fontSize: Math.max(1, element.fontSize - 1) })}>-</Button>
                <Button variant="outline" size="sm" aria-label="Increase font size" onClick={() => onElementChange({ fontSize: element.fontSize + 1 })}>+</Button>
              </div>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Align</span>
                <Select value={element.align} onValueChange={(align) => onElementChange({ align: align as TextAlign })}>
                  <SelectTrigger className="h-8" aria-label="Horizontal alignment">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="left">Left</SelectItem>
                    <SelectItem value="center">Center</SelectItem>
                    <SelectItem value="right">Right</SelectItem>
                    <SelectItem value="justify">Justify</SelectItem>
                  </SelectContent>
                </Select>
              </label>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Vertical align</span>
                <Select value={element.verticalAlign ?? "top"} onValueChange={(verticalAlign) => onElementChange({ verticalAlign: verticalAlign as "top" | "middle" | "bottom" })}>
                  <SelectTrigger className="h-8" aria-label="Vertical alignment">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="top">Top</SelectItem>
                    <SelectItem value="middle">Middle</SelectItem>
                    <SelectItem value="bottom">Bottom</SelectItem>
                  </SelectContent>
                </Select>
              </label>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Wrapping</span>
                <Select value={element.wrap ?? "word"} onValueChange={(wrap) => onElementChange({ wrap: wrap as "word" | "none" })}>
                  <SelectTrigger className="h-8" aria-label="Text wrapping">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="word">Wrap words</SelectItem>
                    <SelectItem value="none">No wrap</SelectItem>
                  </SelectContent>
                </Select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <NumberField label="Line height" value={element.lineHeight ?? 1} onChange={(lineHeight) => onElementChange({ lineHeight })} />
                <NumberField label="Letter spacing" value={element.letterSpacing ?? 0} onChange={(letterSpacing) => onElementChange({ letterSpacing })} />
                <NumberField label="Opacity" value={element.opacity} onChange={(opacity) => onElementChange({ opacity: Math.min(1, Math.max(0, opacity)) })} />
                <NumberField label="Padding" value={element.padding ?? 0} onChange={(padding) => onElementChange({ padding: Math.max(0, padding) })} />
                <NumberField label="Corner radius" value={element.cornerRadius ?? 0} onChange={(cornerRadius) => onElementChange({ cornerRadius: Math.max(0, cornerRadius) })} />
                <NumberField label="Outline" value={element.strokeWidth} onChange={(strokeWidth) => onElementChange({ strokeWidth: Math.max(0, strokeWidth) })} />
              </div>
              <ColorField label="Text colour" value={element.fill} onChange={(fill) => { remember(fill); onElementChange({ fill }) }} />
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Hex</span>
                <HexColorInput value={element.fill} onChange={(fill) => onElementChange({ fill })} className="h-8" aria-label="Text colour hex" />
              </label>
              <ColorField label="Background" value={element.background || "#ffffff"} onChange={(background) => { remember(background); onElementChange({ background }) }} />
              <ColorField label="Outline colour" value={element.stroke} onChange={(stroke) => onElementChange({ stroke })} />
              <p className="text-xs font-semibold uppercase text-muted-foreground">Shadow</p>
              <ColorField label="Shadow colour" value={element.shadowColor || "#000000"} onChange={(shadowColor) => onElementChange({ shadowColor })} />
              <div className="grid grid-cols-3 gap-2">
                <NumberField label="Blur" value={element.shadowBlur ?? 0} onChange={(shadowBlur) => onElementChange({ shadowBlur: Math.max(0, shadowBlur) })} />
                <NumberField label="Offset X" value={element.shadowOffsetX ?? 0} onChange={(shadowOffsetX) => onElementChange({ shadowOffsetX })} />
                <NumberField label="Offset Y" value={element.shadowOffsetY ?? 0} onChange={(shadowOffsetY) => onElementChange({ shadowOffsetY })} />
              </div>
              {recentColors.length > 0 ? (
                <div className="flex flex-wrap gap-1">
                  {recentColors.map((color) => (
                    <button key={color} type="button" aria-label={color} className="size-6 rounded border" style={{ background: color }} onClick={() => onElementChange({ fill: color })} />
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}
          {element.type === "image" ? (
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase text-muted-foreground">Image</p>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Fit</span>
                <Select value={element.fit ?? "fill"} onValueChange={(fit) => onElementChange({ fit: fit as "fill" | "contain" | "cover" })}>
                  <SelectTrigger className="h-8" aria-label="Image fit"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="fill">Fill</SelectItem>
                    <SelectItem value="cover">Cover</SelectItem>
                    <SelectItem value="contain">Contain</SelectItem>
                  </SelectContent>
                </Select>
              </label>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Frame</span>
                <Select value={element.frame ?? "rect"} onValueChange={(frame) => onElementChange({ frame: frame as "rect" | "rounded" | "circle" | "ellipse" | "triangle" | "star" | "hexagon" })}>
                  <SelectTrigger className="h-8" aria-label="Image frame"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="rect">Rectangle</SelectItem>
                    <SelectItem value="rounded">Rounded</SelectItem>
                    <SelectItem value="circle">Circle</SelectItem>
                    <SelectItem value="ellipse">Ellipse</SelectItem>
                    <SelectItem value="triangle">Triangle</SelectItem>
                    <SelectItem value="star">Star</SelectItem>
                    <SelectItem value="hexagon">Hexagon</SelectItem>
                  </SelectContent>
                </Select>
              </label>
              <NumberField label="Opacity" value={element.opacity} onChange={(opacity) => onElementChange({ opacity: Math.min(1, Math.max(0, opacity)) })} />
              <NumberField label="Corner radius" value={element.cornerRadius ?? 0} onChange={(cornerRadius) => onElementChange({ cornerRadius: Math.max(0, cornerRadius) })} />
              <NumberField label="Border width" value={element.strokeWidth} onChange={(strokeWidth) => onElementChange({ strokeWidth: Math.max(0, strokeWidth) })} />
              <ColorField label="Border colour" value={element.stroke} onChange={(stroke) => onElementChange({ stroke })} />
              <NumberField label="Brightness" value={element.brightness ?? 0} onChange={(brightness) => onElementChange({ brightness: Math.min(1, Math.max(-1, brightness)) })} />
              <NumberField label="Contrast" value={element.contrast ?? 0} onChange={(contrast) => onElementChange({ contrast: Math.min(1, Math.max(-1, contrast)) })} />
              <NumberField label="Saturation" value={element.saturation ?? 0} onChange={(saturation) => onElementChange({ saturation: Math.min(1, Math.max(-1, saturation)) })} />
              <div className="grid grid-cols-2 gap-1">
                <Button variant="outline" size="sm" onClick={() => onElementChange({ flipX: !element.flipX })}>Flip horizontal</Button>
                <Button variant="outline" size="sm" onClick={() => onElementChange({ flipY: !element.flipY })}>Flip vertical</Button>
                <Button variant="outline" size="sm" onClick={onStartCrop}>{element.isFrame ? "Edit image" : "Crop"}</Button>
                <Button variant="outline" size="sm" onClick={onReplaceImage}>Replace</Button>
                {element.isFrame ? <Button variant="outline" size="sm" onClick={onClearFrameImage}>Remove image</Button> : null}
                <Button variant="outline" size="sm" onClick={() => onDuplicateLayer(element.id)}>Duplicate</Button>
                <Button variant="outline" size="sm" onClick={() => onDeleteLayer(element.id)}>Delete</Button>
              </div>
              {crop?.id === element.id || frameEdit?.id === element.id ? (
                <div className="space-y-2">
                  {frameEdit?.id === element.id ? (
                    <label className="space-y-1">
                      <span className="text-xs text-muted-foreground">Zoom inside frame</span>
                      <Input
                        type="range"
                        min={1}
                        max={4}
                        step={0.05}
                        value={frameEdit.scale}
                        onChange={(event) => onFrameEdit?.({ ...frameEdit, scale: Number(event.target.value) })}
                      />
                    </label>
                  ) : null}
                  <div className="grid grid-cols-2 gap-1">
                    <Button size="sm" onClick={onApplyCrop}>{frameEdit?.id === element.id ? "Apply" : "Apply crop"}</Button>
                    <Button variant="outline" size="sm" onClick={onCancelCrop}>Cancel</Button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-2">
            <NumberField label="X" value={element.x} onChange={(x) => onElementChange({ x })} />
            <NumberField label="Y" value={element.y} onChange={(y) => onElementChange({ y })} />
            <NumberField label="Width" value={element.width} onChange={(width) => {
              const next = Math.max(12, width)
              if (element.lockRatio && element.width > 0) onElementChange({ width: next, height: Math.max(12, element.height * (next / element.width)) })
              else onElementChange({ width: next })
            }} />
            <NumberField label="Height" value={element.height} onChange={(height) => {
              const next = Math.max(12, height)
              if (element.lockRatio && element.height > 0) onElementChange({ height: next, width: Math.max(12, element.width * (next / element.height)) })
              else onElementChange({ height: next })
            }} />
            <NumberField label="Rotation" value={element.rotation} onChange={(rotation) => onElementChange({ rotation })} />
            <Button variant="outline" size="sm" className="self-end" onClick={() => onElementChange({ rotation: 0 })}>Reset rotation</Button>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              <input type="checkbox" checked={Boolean(element.lockRatio)} onChange={(event) => onElementChange({ lockRatio: event.target.checked })} />
              Lock ratio
            </label>
            <NumberField label="Border" value={element.strokeWidth} onChange={(strokeWidth) => onElementChange({ strokeWidth: Math.max(0, strokeWidth) })} />
          </div>
          <label className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">Fill</span>
            <Input type="color" value={toHex(element.fill)} onChange={(event) => onElementChange({ fill: event.target.value })} className="h-8 w-14 p-1" />
          </label>
          <label className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">Border colour</span>
            <Input type="color" value={toHex(element.stroke)} onChange={(event) => onElementChange({ stroke: event.target.value })} className="h-8 w-14 p-1" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={() => onReorder("forward")}>Forward</Button>
            <Button variant="outline" size="sm" onClick={() => onReorder("backward")}>Backward</Button>
            <Button variant="outline" size="sm" onClick={() => onReorder("front")}>To front</Button>
            <Button variant="outline" size="sm" onClick={() => onReorder("back")}>To back</Button>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {(["left", "center", "right", "top", "middle", "bottom"] as const).map((edge) => (
              <Button key={edge} variant="outline" size="sm" onClick={() => onElementChange(alignElement(element, page, edge))}>{edge}</Button>
            ))}
          </div>
          <div className="flex gap-1">
            <StudioIconButton label={element.locked ? "Unlock" : "Lock"} onClick={() => onElementChange({ locked: !element.locked })}>
              {element.locked ? <Unlock className="size-[18px]" /> : <Lock className="size-[18px]" />}
            </StudioIconButton>
            <StudioIconButton label={element.hidden ? "Show" : "Hide"} onClick={() => onElementChange({ hidden: !element.hidden })}>
              {element.hidden ? <Eye className="size-[18px]" /> : <EyeOff className="size-[18px]" />}
            </StudioIconButton>
          </div>
        </div>
      )}
      <div className="space-y-1 border-t pt-3">
        <p className="text-xs font-semibold uppercase text-muted-foreground">Layers</p>
        {[...page.elements].reverse().map((item, reverseIndex) => {
          const index = page.elements.length - 1 - reverseIndex
          const label = item.name || (item.type === "text" ? item.text.slice(0, 24) : item.type)
          return (
            <div
              key={item.id}
              draggable
              onDragStart={(event) => event.dataTransfer.setData("text/plain", item.id)}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault()
                const id = event.dataTransfer.getData("text/plain")
                if (id) onReorderLayer(id, index)
              }}
              className={cn("flex items-center gap-1 rounded", selectedIds.includes(item.id) && "bg-muted")}
            >
              <button type="button" onClick={() => onSelectIds([item.id])} className="min-w-0 flex-1 truncate px-2 py-1 text-left text-xs">
                {label}
              </button>
              <StudioIconButton label={item.locked ? "Unlock layer" : "Lock layer"} className="size-7" onClick={() => onLayerPatch(item.id, { locked: !item.locked })}>
                {item.locked ? <Unlock className="size-3.5" /> : <Lock className="size-3.5" />}
              </StudioIconButton>
              <StudioIconButton label={item.hidden ? "Show layer" : "Hide layer"} className="size-7" onClick={() => onLayerPatch(item.id, { hidden: !item.hidden })}>
                {item.hidden ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
              </StudioIconButton>
              <StudioIconButton label="Rename layer" className="size-7" onClick={() => {
                const name = window.prompt("Layer name", item.name || label)
                if (name !== null) onLayerPatch(item.id, { name })
              }}>
                <span className="text-[10px]">Aa</span>
              </StudioIconButton>
              <StudioIconButton label="Duplicate layer" className="size-7" onClick={() => onDuplicateLayer(item.id)}>
                <span className="text-[10px]">+</span>
              </StudioIconButton>
              <StudioIconButton label="Delete layer" className="size-7" onClick={() => onDeleteLayer(item.id)}>
                <span className="text-[10px]">×</span>
              </StudioIconButton>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function toHex(color: string) {
  return /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#000000"
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-2">
      <span className="text-xs text-muted-foreground">{label}</span>
      <Input type="color" aria-label={label} value={toHex(value)} onChange={(event) => onChange(event.target.value)} className="h-8 w-14 p-1" />
    </label>
  )
}
