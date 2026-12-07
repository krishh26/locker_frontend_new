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
  return (
    <div className="pointer-events-auto flex h-20 items-center gap-3 rounded-lg border bg-card/95 px-3 shadow-md backdrop-blur-sm">
      <div className="flex gap-2 overflow-x-auto">
        {pages.map((page, index) => (
          <button
            key={page.id}
            type="button"
            onClick={() => onSelect(page.id)}
            className={cn(
              "flex w-16 shrink-0 flex-col items-center gap-1 rounded-md border p-1 text-[10px]",
              page.id === activeId ? "border-primary ring-2 ring-primary/30" : "border-border",
            )}
          >
            <span
              className="block h-12 w-full rounded-sm border"
              style={{ background: page.background }}
            >
              <span className="block h-full w-full overflow-hidden">
                {page.elements.slice(0, 4).map((element) => (
                  <span
                    key={element.id}
                    className="block"
                    style={{
                      height: 3,
                      width: `${Math.min(100, (element.width / page.width) * 100)}%`,
                      marginTop: 2,
                      marginLeft: `${Math.min(80, (element.x / page.width) * 100)}%`,
                      background: element.fill,
                    }}
                  />
                ))}
              </span>
            </span>
            {index + 1}
          </button>
        ))}
      </div>
      <div className="ml-auto flex gap-1">
        <StudioIconButton label="Move page earlier" onClick={() => onMove(-1)}>
          <ChevronLeft className="size-[18px]" />
        </StudioIconButton>
        <StudioIconButton label="Move page later" onClick={() => onMove(1)}>
          <ChevronRight className="size-[18px]" />
        </StudioIconButton>
        <StudioIconButton label="Add page" onClick={onAdd}>
          <Plus className="size-[18px]" />
        </StudioIconButton>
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
