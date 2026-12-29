"use client"

import { PaintBucket, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { BACKGROUND_SWATCHES, parseBackgroundHex } from "../lib/background"
import { StudioColorPicker } from "./studio-color-picker"

export function StudioPageToolbar({
  background,
  onPaint,
  onPaintPreview,
  onPaintCommit,
  onReset,
  onOpenBackground,
}: {
  background: string
  onPaint: (color: string) => void
  onPaintPreview: (color: string) => void
  onPaintCommit: () => void
  onReset: () => void
  onOpenBackground: () => void
}) {
  const current = parseBackgroundHex(background) ?? "#ffffff"
  return (
    <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center px-3">
      <div className="pointer-events-auto flex max-w-full items-center gap-2 overflow-x-auto rounded-xl border border-black/5 bg-white/95 px-2 py-1.5 shadow-[0_8px_24px_rgba(15,23,42,0.08)]">
        <span className="hidden shrink-0 px-1 text-xs font-medium text-muted-foreground sm:inline">Background</span>
        <div onPointerUp={onPaintCommit} onPointerCancel={onPaintCommit}>
          <StudioColorPicker value={current} onChange={onPaintPreview} onCommit={onPaintCommit} />
        </div>
        <div className="flex items-center gap-1">
          {BACKGROUND_SWATCHES.slice(0, 8).map((color) => (
            <button
              key={color}
              type="button"
              aria-label={color}
              className="size-6 shrink-0 rounded-md border border-black/10"
              style={{ background: color }}
              onClick={() => onPaint(color)}
            />
          ))}
        </div>
        <Button type="button" variant="ghost" size="sm" className="h-8" onClick={onOpenBackground}>
          <PaintBucket className="size-3.5" />
          Edit
        </Button>
        <Button type="button" variant="ghost" size="sm" className="h-8" onClick={onReset}>
          <RotateCcw className="size-3.5" />
          Reset
        </Button>
      </div>
    </div>
  )
}
