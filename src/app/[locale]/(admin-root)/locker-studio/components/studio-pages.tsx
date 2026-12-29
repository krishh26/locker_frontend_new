"use client"

import { ChevronLeft, ChevronRight, Copy, Plus, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { StudioPage } from "../lib/document"
import { StudioIconButton } from "./studio-icon-button"

type Props = {
  pages: StudioPage[]
  activeId: string
  onSelect: (id: string) => void
  onAdd: () => void
  onDuplicate: () => void
  onDelete: () => void
  onMove: (direction: -1 | 1) => void
}

export function StudioPages({ pages, activeId, onSelect, onAdd, onDuplicate, onDelete, onMove }: Props) {
  const activeIndex = Math.max(0, pages.findIndex((page) => page.id === activeId))
  return (
    <div className="flex h-12 min-w-0 flex-1 items-center gap-2">
      <div className="editor-scrollbar-hidden flex min-w-0 flex-1 gap-1.5 overflow-x-auto">
        {pages.map((page, index) => (
          <button
            key={page.id}
            type="button"
            onClick={() => onSelect(page.id)}
            aria-label={`Page ${index + 1}`}
            className={cn(
              "flex h-9 w-12 shrink-0 flex-col items-center justify-center rounded-lg border bg-white text-[10px] transition hover:border-slate-300",
              page.id === activeId ? "border-primary/50 ring-2 ring-primary/15" : "border-black/10",
            )}
          >
            <span className="block h-4 w-7 rounded-sm border" style={{ background: page.background }} />
            {index + 1}
          </button>
        ))}
      </div>
      <span className="hidden shrink-0 text-xs text-muted-foreground sm:inline">{activeIndex + 1} / {pages.length}</span>
      <div className="ml-auto flex shrink-0 items-center gap-1">
        <StudioIconButton label="Move page earlier" onClick={() => onMove(-1)}>
          <ChevronLeft className="size-[18px]" />
        </StudioIconButton>
        <StudioIconButton label="Move page later" onClick={() => onMove(1)}>
          <ChevronRight className="size-[18px]" />
        </StudioIconButton>
        <button type="button" onClick={onAdd} className="inline-flex h-8 items-center gap-1 rounded-md border border-border/80 bg-background px-2 text-xs font-medium hover:bg-accent">
          <Plus className="size-3.5" />
          Add page
        </button>
        <StudioIconButton label="Duplicate page" onClick={onDuplicate}>
          <Copy className="size-[18px]" />
        </StudioIconButton>
        <StudioIconButton label="Delete page" onClick={onDelete}>
          <Trash2 className="size-[18px]" />
        </StudioIconButton>
      </div>
    </div>
  )
}
