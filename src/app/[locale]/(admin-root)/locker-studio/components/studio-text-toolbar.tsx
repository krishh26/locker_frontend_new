"use client"

import { useEffect, useState, type ReactNode } from "react"
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  CaseSensitive,
  Copy,
  Italic,
  Layers,
  List,
  ListOrdered,
  Minus,
  MoreHorizontal,
  MoveVertical,
  Play,
  Plus,
  Sparkles,
  Strikethrough,
  Trash2,
  Underline,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { cn } from "@/lib/utils"
import type { ElementAnimation, FontStyle, ListStyle, TextCase, TextElement } from "../lib/document"
import { StudioColorPicker } from "./studio-color-picker"
import { FloatingToolbarFrame, type ToolbarAnchor, type ToolbarViewport } from "./studio-floating-toolbar"
import { StudioFontSelect } from "./studio-font-select"
import { StudioIconButton } from "./studio-icon-button"

export type TextAnchor = ToolbarAnchor
type Viewport = ToolbarViewport

type ToolbarMenu = "case" | "align" | "lists" | "spacing" | "opacity" | "effects" | "animate" | "more" | null

type Props = {
  element: TextElement
  anchor: TextAnchor | null
  viewport: Viewport | null
  onChange: (patch: Partial<TextElement>) => void
  onReorder: (direction: "forward" | "backward" | "front" | "back") => void
  onDuplicate: () => void
  onDelete: () => void
  onTogglePosition: () => void
  positionOpen: boolean
  onPreviewAnimation: () => void
}

const LIST_STYLES: { id: ListStyle; label: string; icon: typeof List }[] = [
  { id: "none", label: "No list", icon: Minus },
  { id: "bullet", label: "Bullets", icon: List },
  { id: "numbered", label: "Numbered", icon: ListOrdered },
  { id: "dash", label: "Dashes", icon: List },
]
const TEXT_CASES: { id: TextCase; label: string }[] = [
  { id: "none", label: "As typed" },
  { id: "uppercase", label: "UPPERCASE" },
  { id: "lowercase", label: "lowercase" },
  { id: "title", label: "Title Case" },
]
const ANIMATIONS: { id: ElementAnimation; label: string }[] = [
  { id: "none", label: "None" },
  { id: "fade", label: "Fade" },
  { id: "rise", label: "Rise" },
  { id: "pop", label: "Pop" },
]

function nextFontStyle(current: FontStyle, toggle: "bold" | "italic"): FontStyle {
  const bold = current.includes("bold")
  const italic = current.includes("italic")
  if (toggle === "bold") return bold ? (italic ? "italic" : "normal") : italic ? "bold italic" : "bold"
  return italic ? (bold ? "bold" : "normal") : bold ? "bold italic" : "italic"
}

function MenuPopover({
  id,
  menu,
  setMenu,
  label,
  trigger,
  children,
  className,
}: {
  id: Exclude<ToolbarMenu, null>
  menu: ToolbarMenu
  setMenu: (menu: ToolbarMenu) => void
  label: string
  trigger: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <Popover open={menu === id} onOpenChange={(open) => setMenu(open ? id : menu === id ? null : menu)}>
      <PopoverTrigger asChild>
        <Button type="button" variant={menu === id ? "secondary" : "ghost"} size="sm" className="h-8 gap-1 px-1.5" aria-label={label} aria-expanded={menu === id}>
          {trigger}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="start"
        sideOffset={8}
        collisionPadding={12}
        avoidCollisions
        className={cn("z-50 w-64 p-3", className)}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onPointerDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        {children}
      </PopoverContent>
    </Popover>
  )
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  onChange,
  onReset,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  onReset: () => void
}) {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => {
    setDraft(String(value))
  }, [value])

  const commit = (raw: string) => {
    const next = Number(raw)
    if (!Number.isFinite(next)) {
      setDraft(String(value))
      return
    }
    onChange(Math.min(max, Math.max(min, next)))
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium">{label}</span>
        <button type="button" className="text-[11px] text-muted-foreground underline" onClick={onReset}>
          Reset
        </button>
      </div>
      <div className="flex items-center gap-2">
        <input
          aria-label={label}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className="min-w-0 flex-1"
        />
        <Input
          aria-label={`${label} value`}
          inputMode="decimal"
          value={draft}
          onChange={(event) => {
            const next = event.target.value
            setDraft(next)
            const parsed = Number(next)
            if (Number.isFinite(parsed)) onChange(Math.min(max, Math.max(min, parsed)))
          }}
          onBlur={() => commit(draft)}
          onKeyDown={(event) => {
            event.stopPropagation()
            if (event.key === "Enter") event.currentTarget.blur()
          }}
          className="h-8 w-16 px-2 text-center text-xs"
        />
      </div>
    </div>
  )
}

function FontSizeControl({ value, onChange }: { value: number; onChange: (size: number) => void }) {
  const [draft, setDraft] = useState(String(value))
  useEffect(() => {
    setDraft(String(value))
  }, [value])

  const commit = (raw: string) => {
    const next = Number(raw)
    if (!Number.isFinite(next) || next < 1) {
      setDraft(String(value))
      return
    }
    onChange(Math.max(1, Math.round(next)))
  }

  return (
    <div className="flex h-8 shrink-0 items-center rounded-md border border-border/70 bg-background dark:border-input/70 dark:bg-input/30">
      <StudioIconButton label="Decrease font size" className="size-7 rounded-md" onClick={() => onChange(Math.max(1, value - 1))}>
        <Minus className="size-4" />
      </StudioIconButton>
      <Input
        aria-label="Font size"
        inputMode="numeric"
        value={draft}
        onChange={(event) => {
          const next = event.target.value
          setDraft(next)
          const parsed = Number(next)
          if (Number.isFinite(parsed) && parsed >= 1) onChange(Math.max(1, Math.round(parsed)))
        }}
        onBlur={() => commit(draft)}
        onKeyDown={(event) => {
          event.stopPropagation()
          if (event.key === "Enter") event.currentTarget.blur()
        }}
        className="h-7 w-10 border-0 bg-transparent px-0 text-center text-xs shadow-none focus-visible:ring-0 md:text-xs"
      />
      <StudioIconButton label="Increase font size" className="size-7 rounded-md" onClick={() => onChange(value + 1)}>
        <Plus className="size-4" />
      </StudioIconButton>
    </div>
  )
}

function TextFormattingControls({
  element,
  onChange,
}: {
  element: TextElement
  onChange: (patch: Partial<TextElement>) => void
}) {
  return (
    <>
      <StudioIconButton
        variant={element.fontStyle.includes("bold") ? "secondary" : "ghost"}
        label="Bold"
        aria-pressed={element.fontStyle.includes("bold")}
        onClick={() => onChange({ fontStyle: nextFontStyle(element.fontStyle, "bold") })}
      >
        <Bold className="size-[18px]" />
      </StudioIconButton>
      <StudioIconButton
        variant={element.fontStyle.includes("italic") ? "secondary" : "ghost"}
        label="Italic"
        aria-pressed={element.fontStyle.includes("italic")}
        onClick={() => onChange({ fontStyle: nextFontStyle(element.fontStyle, "italic") })}
      >
        <Italic className="size-[18px]" />
      </StudioIconButton>
      <StudioIconButton
        variant={element.underline ? "secondary" : "ghost"}
        label="Underline"
        aria-pressed={Boolean(element.underline)}
        onClick={() => onChange({ underline: !element.underline })}
      >
        <Underline className="size-[18px]" />
      </StudioIconButton>
      <StudioIconButton
        variant={element.strikethrough ? "secondary" : "ghost"}
        label="Strikethrough"
        aria-pressed={Boolean(element.strikethrough)}
        onClick={() => onChange({ strikethrough: !element.strikethrough })}
      >
        <Strikethrough className="size-[18px]" />
      </StudioIconButton>
    </>
  )
}

export function TextContextToolbar({
  element,
  anchor,
  viewport,
  onChange,
  onReorder,
  onDuplicate,
  onDelete,
  onTogglePosition,
  positionOpen,
  onPreviewAnimation,
}: Props) {
  const [menu, setMenu] = useState<ToolbarMenu>(null)
  const compact = true
  const align = element.align
  const AlignIcon = align === "center" ? AlignCenter : align === "right" ? AlignRight : align === "justify" ? AlignJustify : AlignLeft
  const listStyle = element.listStyle ?? "none"
  const textCase = element.textCase ?? "none"
  const animation = element.animation ?? "none"

  useEffect(() => {
    setMenu(null)
  }, [element.id])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(null)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  return (
    <FloatingToolbarFrame anchor={anchor} viewport={viewport} measureKey={`${element.id}:${compact ? "compact" : "full"}`}>
      <div
        role="toolbar"
        aria-label="Text formatting"
        data-studio-text-toolbar=""
        className="pointer-events-auto flex w-max max-w-full items-center gap-0.5 overflow-x-auto rounded-lg border bg-background/95 p-1 shadow-lg backdrop-blur"
        onPointerDown={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.stopPropagation()}
        onKeyDown={(event) => event.stopPropagation()}
      >
        <StudioFontSelect variant="toolbar" value={element.fontFamily} onChange={(fontFamily) => onChange({ fontFamily })} />
        <FontSizeControl value={element.fontSize} onChange={(fontSize) => onChange({ fontSize })} />
        <StudioColorPicker value={element.fill} onChange={(fill) => onChange({ fill })} />
        <Separator orientation="vertical" className="mx-0.5 h-6" />
        <TextFormattingControls element={element} onChange={onChange} />
        <MenuPopover
          id="case"
          menu={menu}
          setMenu={setMenu}
          label="Text case"
          trigger={<CaseSensitive className="size-[18px]" />}
        >
          <div className="grid gap-1">
            {TEXT_CASES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={cn("rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent", textCase === item.id && "bg-accent")}
                onClick={() => {
                  onChange({ textCase: item.id })
                  setMenu(null)
                }}
              >
                {item.label}
              </button>
            ))}
          </div>
        </MenuPopover>
        <MenuPopover
          id="align"
          menu={menu}
          setMenu={setMenu}
          label="Text alignment"
          trigger={<AlignIcon className="size-[18px]" />}
        >
          <div className="grid grid-cols-4 gap-1">
            {(["left", "center", "right", "justify"] as const).map((value) => {
              const Icon = value === "left" ? AlignLeft : value === "center" ? AlignCenter : value === "right" ? AlignRight : AlignJustify
              return (
                <StudioIconButton
                  key={value}
                  variant={align === value ? "secondary" : "ghost"}
                  label={`Align ${value}`}
                  onClick={() => {
                    onChange({ align: value })
                    setMenu(null)
                  }}
                >
                  <Icon className="size-[18px]" />
                </StudioIconButton>
              )
            })}
          </div>
        </MenuPopover>
        <MenuPopover
          id="lists"
          menu={menu}
          setMenu={setMenu}
          label="Lists"
          trigger={<List className="size-[18px]" />}
        >
          <div className="grid grid-cols-2 gap-2">
            {LIST_STYLES.map((item) => {
              const Icon = item.icon
              return (
                <button
                  key={item.id}
                  type="button"
                  className={cn(
                    "flex flex-col items-center gap-1 rounded-md border px-2 py-2 text-xs hover:bg-accent",
                    listStyle === item.id && "border-primary bg-accent",
                  )}
                  onClick={() => {
                    onChange({ listStyle: item.id })
                    setMenu(null)
                  }}
                >
                  <Icon className="size-4" />
                  {item.label}
                </button>
              )
            })}
          </div>
        </MenuPopover>
        <MenuPopover id="spacing" menu={menu} setMenu={setMenu} label="Spacing" trigger={compact ? <MoveVertical className="size-[18px]" /> : <>Spacing</>} className="w-72">
          <div className="space-y-4">
            <SliderField
              label="Letter spacing"
              value={element.letterSpacing ?? 0}
              min={-4}
              max={20}
              step={0.5}
              onChange={(letterSpacing) => onChange({ letterSpacing })}
              onReset={() => onChange({ letterSpacing: 0 })}
            />
            <SliderField
              label="Line spacing"
              value={element.lineHeight ?? 1}
              min={0.6}
              max={3}
              step={0.1}
              onChange={(lineHeight) => onChange({ lineHeight })}
              onReset={() => onChange({ lineHeight: 1 })}
            />
            <div className="space-y-2">
              <p className="text-xs font-medium">Anchor text box</p>
              <div className="grid grid-cols-3 gap-1">
                {(["top", "middle", "bottom"] as const).map((value) => (
                  <Button
                    key={value}
                    type="button"
                    size="sm"
                    variant={(element.verticalAlign ?? "top") === value ? "secondary" : "outline"}
                    onClick={() => onChange({ verticalAlign: value })}
                  >
                    {value}
                  </Button>
                ))}
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-medium">More settings</p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="w-full"
                onClick={() => onChange({ wrap: element.wrap === "none" ? "word" : "none" })}
              >
                {element.wrap === "none" ? "Wrap text" : "Disable wrap"}
              </Button>
            </div>
          </div>
        </MenuPopover>
        <MenuPopover
          id="opacity"
          menu={menu}
          setMenu={setMenu}
          label="Transparency"
          trigger={<>{Math.round(element.opacity * 100)}%</>}
        >
          <SliderField
            label="Transparency"
            value={Math.round(element.opacity * 100)}
            min={0}
            max={100}
            step={1}
            onChange={(value) => onChange({ opacity: value / 100 })}
            onReset={() => onChange({ opacity: 1 })}
          />
        </MenuPopover>
        <MenuPopover id="effects" menu={menu} setMenu={setMenu} label="Effects" trigger={<><Sparkles className="size-[18px]" />{compact ? null : "Effects"}</>} className="w-72">
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-1">
              <Button type="button" size="sm" variant={(element.shadowBlur ?? 0) > 0 && (element.shadowOffsetX ?? 0) === 0 && (element.shadowOffsetY ?? 0) === 0 ? "secondary" : "outline"} onClick={() => onChange({ shadowBlur: 12, shadowOffsetX: 0, shadowOffsetY: 0, shadowColor: element.shadowColor || "#000000" })}>
                Glow
              </Button>
              <Button type="button" size="sm" variant={(element.shadowBlur ?? 0) > 0 && ((element.shadowOffsetX ?? 0) !== 0 || (element.shadowOffsetY ?? 0) !== 0) ? "secondary" : "outline"} onClick={() => onChange({ shadowBlur: 8, shadowOffsetX: 2, shadowOffsetY: 4, shadowColor: element.shadowColor || "#000000" })}>
                Shadow
              </Button>
              <Button type="button" size="sm" variant={element.strokeWidth > 0 ? "secondary" : "outline"} onClick={() => onChange({ strokeWidth: element.strokeWidth > 0 ? 0 : 1, stroke: element.stroke || "#111827" })}>
                Outline
              </Button>
              <Button type="button" size="sm" variant={element.background ? "secondary" : "outline"} onClick={() => onChange({ background: element.background ? undefined : "#fef3c7" })}>
                Background
              </Button>
            </div>
            <SliderField
              label="Shadow blur"
              value={element.shadowBlur ?? 0}
              min={0}
              max={40}
              step={1}
              onChange={(shadowBlur) => onChange({ shadowBlur, shadowColor: element.shadowColor || "#000000" })}
              onReset={() => onChange({ shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0 })}
            />
            <div className="grid grid-cols-2 gap-2">
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Offset X</span>
                <Input
                  aria-label="Shadow offset X"
                  type="number"
                  value={element.shadowOffsetX ?? 0}
                  onChange={(event) => {
                    const next = Number(event.target.value)
                    if (Number.isFinite(next)) onChange({ shadowOffsetX: next })
                  }}
                  onKeyDown={(event) => event.stopPropagation()}
                  className="h-8"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs text-muted-foreground">Offset Y</span>
                <Input
                  aria-label="Shadow offset Y"
                  type="number"
                  value={element.shadowOffsetY ?? 0}
                  onChange={(event) => {
                    const next = Number(event.target.value)
                    if (Number.isFinite(next)) onChange({ shadowOffsetY: next })
                  }}
                  onKeyDown={(event) => event.stopPropagation()}
                  className="h-8"
                />
              </label>
            </div>
            <label className="space-y-1">
              <span className="text-xs text-muted-foreground">Outline width</span>
              <Input
                aria-label="Outline width"
                type="number"
                min={0}
                value={element.strokeWidth}
                onChange={(event) => {
                  const next = Number(event.target.value)
                  if (Number.isFinite(next)) onChange({ strokeWidth: Math.max(0, next) })
                }}
                onKeyDown={(event) => event.stopPropagation()}
                className="h-8"
              />
            </label>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">Shadow colour</span>
              <StudioColorPicker value={element.shadowColor || "#000000"} onChange={(shadowColor) => onChange({ shadowColor })} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">Background</span>
              <StudioColorPicker value={element.background || "#ffffff"} onChange={(background) => onChange({ background })} />
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="w-full"
              onClick={() => onChange({ shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0, strokeWidth: 0, background: undefined })}
            >
              Remove effects
            </Button>
          </div>
        </MenuPopover>
        <MenuPopover id="animate" menu={menu} setMenu={setMenu} label="Animate" trigger={compact ? <Play className="size-[18px]" /> : <>Animate</>}>
          <div className="grid gap-1">
            {ANIMATIONS.map((item) => (
              <button
                key={item.id}
                type="button"
                className={cn("rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent", animation === item.id && "bg-accent")}
                onClick={() => {
                  onChange({ animation: item.id })
                  if (item.id !== "none") onPreviewAnimation()
                }}
              >
                {item.label}
              </button>
            ))}
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="mt-1"
              disabled={animation === "none"}
              onClick={onPreviewAnimation}
            >
              Preview
            </Button>
          </div>
        </MenuPopover>
        <StudioIconButton
          label="Position"
          variant={positionOpen ? "secondary" : "ghost"}
          aria-pressed={positionOpen}
          onClick={() => {
            setMenu(null)
            onTogglePosition()
          }}
        >
          <Layers className="size-[18px]" />
        </StudioIconButton>
        <DropdownMenu open={menu === "more"} onOpenChange={(open) => setMenu(open ? "more" : menu === "more" ? null : menu)}>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="size-8" aria-label="More text options">
              <MoreHorizontal className="size-[18px]" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" collisionPadding={8} className="w-52" onPointerDown={(event) => event.stopPropagation()}>
            <DropdownMenuItem onClick={() => onChange({ wrap: element.wrap === "none" ? "word" : "none" })}>
              {element.wrap === "none" ? "Wrap text" : "Disable wrap"}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onDuplicate}>
              <Copy className="size-4" />
              Duplicate
            </DropdownMenuItem>
            <DropdownMenuItem onClick={onDelete}>
              <Trash2 className="size-4" />
              Delete
            </DropdownMenuItem>
            {compact ? (
              <>
                <DropdownMenuItem onClick={() => onChange({ textCase: textCase === "uppercase" ? "none" : "uppercase" })}>
                  {textCase === "uppercase" ? "As typed" : "UPPERCASE"}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onChange({ listStyle: listStyle === "bullet" ? "none" : "bullet" })}>
                  {listStyle === "bullet" ? "Remove list" : "Bullets"}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onChange({ animation: animation === "none" ? "fade" : "none" })}>
                  {animation === "none" ? "Fade in" : "Remove animation"}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => onReorder("front")}>Bring to front</DropdownMenuItem>
                <DropdownMenuItem onClick={() => onReorder("back")}>Send to back</DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </FloatingToolbarFrame>
  )
}
