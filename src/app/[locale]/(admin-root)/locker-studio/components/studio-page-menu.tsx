"use client"

import {
  Clipboard,
  Clock3,
  Copy,
  Hash,
  MessageSquarePlus,
  MonitorPlay,
  Paintbrush,
  Plus,
  Presentation,
  Scaling,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

type Props = {
  point: { x: number; y: number } | null
  onClose: () => void
  canPaste: boolean
  guidesOn: boolean
  onCopy: () => void
  onCopyStyle: () => void
  onPaste: () => void
  onDuplicatePage: () => void
  onAddPage: () => void
  onComment: () => void
  onTiming: () => void
  onResize: () => void
  onToggleGuides: () => void
  onAddGuide: (axis: "x" | "y") => void
  onClearGuides: () => void
  onVideo: () => void
  onWhiteboard: () => void
}

export function StudioPageMenu({
  point,
  onClose,
  canPaste,
  guidesOn,
  onCopy,
  onCopyStyle,
  onPaste,
  onDuplicatePage,
  onAddPage,
  onComment,
  onTiming,
  onResize,
  onToggleGuides,
  onAddGuide,
  onClearGuides,
  onVideo,
  onWhiteboard,
}: Props) {
  return (
    <DropdownMenu open={point !== null} onOpenChange={(open) => { if (!open) onClose() }}>
      <DropdownMenuTrigger asChild>
        <span
          className="pointer-events-none fixed size-px"
          style={{ left: point?.x ?? 0, top: point?.y ?? 0 }}
        />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-64" align="start">
        <DropdownMenuItem onClick={onCopy}>
          <Copy className="size-4" /> Copy <DropdownMenuShortcut>Ctrl+C</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onCopyStyle}>
          <Paintbrush className="size-4" /> Copy page style
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!canPaste} onClick={onPaste}>
          <Clipboard className="size-4" /> Paste <DropdownMenuShortcut>Ctrl+V</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onDuplicatePage}>
          <Copy className="size-4" /> Duplicate page <DropdownMenuShortcut>Ctrl+D</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onAddPage}>
          <Plus className="size-4" /> Add page <DropdownMenuShortcut>Ctrl+Enter</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onComment}>
          <MessageSquarePlus className="size-4" /> Comment <DropdownMenuShortcut>Ctrl+Alt+N</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onTiming}>
          <Clock3 className="size-4" /> Show element timing
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={onResize}>
          <Scaling className="size-4" /> Resize page
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Hash className="size-4" /> Guides
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuItem onClick={onToggleGuides}>{guidesOn ? "Hide guides" : "Show guides"}</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onAddGuide("y")}>Add horizontal guide</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onAddGuide("x")}>Add vertical guide</DropdownMenuItem>
            <DropdownMenuItem onClick={onClearGuides}>Clear guides</DropdownMenuItem>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem onClick={onVideo}>
          <MonitorPlay className="size-4" /> Edit as video
        </DropdownMenuItem>
        <DropdownMenuItem onClick={onWhiteboard}>
          <Presentation className="size-4" /> Expand to whiteboard
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
