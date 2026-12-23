"use client"

import { useEffect, useState } from "react"
import { Eye, EyeOff, Image as ImageIcon, Lock, Shapes, Type, Unlock, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { cn } from "@/lib/utils"
import { type StudioElement, type StudioPage } from "../lib/document"
import { StudioIconButton } from "./studio-icon-button"

type Props = {
  page: StudioPage
  element: StudioElement | null
  selectedIds: string[]
  onClose: () => void
  onElementChange: (patch: Partial<StudioElement>) => void
  onReorder: (direction: "forward" | "backward" | "front" | "back") => void
  onAlignPage: (edge: "left" | "center" | "right" | "top" | "middle" | "bottom") => void
  onSelectIds: (ids: string[]) => void
  onLayerPatch: (id: string, patch: Partial<StudioElement>) => void
  onReorderLayer: (id: string, index: number) => void
}

function NumberField({
  label,
  value,
  disabled,
  min,
  onChange,
}: {
  label: string
  value: number
  disabled?: boolean
  min?: number
  onChange: (value: number) => void
}) {
  const [draft, setDraft] = useState(String(Math.round(value * 10) / 10))
  useEffect(() => {
    setDraft(String(Math.round(value * 10) / 10))
  }, [value])

  const commit = (raw: string) => {
    const next = Number(raw)
    if (!Number.isFinite(next) || (min != null && next < min)) {
      setDraft(String(Math.round(value * 10) / 10))
      return
    }
    onChange(next)
  }

  return (
    <label className="space-y-1">
      <span className="text-xs text-muted-foreground">{label}</span>
      <Input
        aria-label={label}
        type="number"
        disabled={disabled}
        value={draft}
        onChange={(event) => {
          const next = event.target.value
          setDraft(next)
          const parsed = Number(next)
          if (Number.isFinite(parsed) && (min == null || parsed >= min)) onChange(parsed)
        }}
        onBlur={() => commit(draft)}
        onKeyDown={(event) => {
          event.stopPropagation()
          if (event.key === "Enter") event.currentTarget.blur()
        }}
        className="h-8"
      />
    </label>
  )
}

function layerLabel(element: StudioElement) {
  if (element.name) return element.name
  if (element.type === "text") return element.text.slice(0, 28) || "Text"
  if (element.type === "image") return "Image"
  return element.shape
}

function LayerIcon({ element }: { element: StudioElement }) {
  if (element.type === "text") return <Type className="size-3.5 shrink-0" />
  if (element.type === "image") return <ImageIcon className="size-3.5 shrink-0" />
  return <Shapes className="size-3.5 shrink-0" />
}

export function StudioPositionPanel({
  page,
  element,
  selectedIds,
  onClose,
  onElementChange,
  onReorder,
  onAlignPage,
  onSelectIds,
  onLayerPatch,
  onReorderLayer,
}: Props) {
  const locked = Boolean(element?.locked)

  return (
    <aside
      aria-label="Position"
      className="flex h-full w-[min(300px,calc(100dvw-5.5rem))] shrink-0 flex-col border-r bg-card max-md:absolute max-md:left-[72px] max-md:top-0 max-md:z-30 md:w-[280px]"
      onPointerDown={(event) => event.stopPropagation()}
    >
      <header className="flex items-center justify-between border-b px-3 py-2">
        <h2 className="text-sm font-semibold">Position</h2>
        <StudioIconButton label="Close position" onClick={onClose}>
          <X className="size-4" />
        </StudioIconButton>
      </header>
      <Tabs defaultValue="arrange" className="flex min-h-0 flex-1 flex-col gap-0">
        <div className="border-b px-3 py-2">
          <TabsList className="w-full">
            <TabsTrigger value="arrange">Arrange</TabsTrigger>
            <TabsTrigger value="layers">Layers</TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="arrange" className="editor-scrollbar-hidden min-h-0 flex-1 overflow-y-auto p-3">
          {element ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" disabled={locked} onClick={() => onReorder("forward")}>Forward</Button>
                <Button variant="outline" size="sm" disabled={locked} onClick={() => onReorder("backward")}>Backward</Button>
                <Button variant="outline" size="sm" disabled={locked} onClick={() => onReorder("front")}>To front</Button>
                <Button variant="outline" size="sm" disabled={locked} onClick={() => onReorder("back")}>To back</Button>
              </div>
              <div>
                <p className="mb-2 text-xs font-medium">Align to page</p>
                <div className="grid grid-cols-3 gap-1">
                  {(["top", "middle", "bottom", "left", "center", "right"] as const).map((edge) => (
                    <Button key={edge} variant="outline" size="sm" disabled={locked} onClick={() => onAlignPage(edge)}>
                      {edge}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <NumberField
                  label="Width"
                  value={element.width}
                  min={12}
                  disabled={locked}
                  onChange={(width) => {
                    const next = Math.max(12, width)
                    if (element.lockRatio && element.width > 0) {
                      onElementChange({ width: next, height: Math.max(12, element.height * (next / element.width)) })
                    } else onElementChange({ width: next })
                  }}
                />
                <NumberField
                  label="Height"
                  value={element.height}
                  min={12}
                  disabled={locked}
                  onChange={(height) => {
                    const next = Math.max(12, height)
                    if (element.lockRatio && element.height > 0) {
                      onElementChange({ height: next, width: Math.max(12, element.width * (next / element.height)) })
                    } else onElementChange({ height: next })
                  }}
                />
                <NumberField label="X" value={element.x} disabled={locked} onChange={(x) => onElementChange({ x })} />
                <NumberField label="Y" value={element.y} disabled={locked} onChange={(y) => onElementChange({ y })} />
                <NumberField label="Rotation" value={element.rotation} disabled={locked} onChange={(rotation) => onElementChange({ rotation })} />
                <label className="flex items-end gap-2 pb-1 text-xs text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={Boolean(element.lockRatio)}
                    disabled={locked}
                    onChange={(event) => onElementChange({ lockRatio: event.target.checked })}
                  />
                  Lock ratio
                </label>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Select an element to arrange it.</p>
          )}
        </TabsContent>
        <TabsContent value="layers" className="editor-scrollbar-hidden min-h-0 flex-1 overflow-y-auto p-3">
          <div className="space-y-1">
            {[...page.elements].reverse().map((item, reverseIndex) => {
              const index = page.elements.length - 1 - reverseIndex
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
                  className={cn("flex items-center gap-1 rounded-md", selectedIds.includes(item.id) && "bg-muted")}
                >
                  <button
                    type="button"
                    onClick={() => onSelectIds([item.id])}
                    className="flex min-w-0 flex-1 items-center gap-2 px-2 py-1.5 text-left text-xs"
                  >
                    <LayerIcon element={item} />
                    <span className="truncate">{layerLabel(item)}</span>
                  </button>
                  <StudioIconButton
                    label={item.locked ? "Unlock layer" : "Lock layer"}
                    className="size-7"
                    onClick={() => onLayerPatch(item.id, { locked: !item.locked })}
                  >
                    {item.locked ? <Unlock className="size-3.5" /> : <Lock className="size-3.5" />}
                  </StudioIconButton>
                  <StudioIconButton
                    label={item.hidden ? "Show layer" : "Hide layer"}
                    className="size-7"
                    onClick={() => onLayerPatch(item.id, { hidden: !item.hidden })}
                  >
                    {item.hidden ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
                  </StudioIconButton>
                </div>
              )
            })}
          </div>
        </TabsContent>
      </Tabs>
    </aside>
  )
}
