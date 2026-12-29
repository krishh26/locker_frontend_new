"use client"

import { useEffect, useRef, useState, type PointerEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

type Rgb = { r: number; g: number; b: number }
type Hsv = { h: number; s: number; v: number }

const FALLBACK = "#111827"

export function parseHexColor(value: string): string | null {
  const trimmed = value.trim()
  const raw = trimmed.startsWith("#") ? trimmed.slice(1) : trimmed
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw.split("").map((digit) => `${digit}${digit}`).join("").toLowerCase()}`
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) return `#${raw.toLowerCase()}`
  return null
}

function normalizeHex(value: string) {
  return parseHexColor(value) ?? FALLBACK
}

function hexToRgb(hex: string): Rgb {
  const value = normalizeHex(hex)
  return {
    r: Number.parseInt(value.slice(1, 3), 16),
    g: Number.parseInt(value.slice(3, 5), 16),
    b: Number.parseInt(value.slice(5, 7), 16),
  }
}

function rgbToHex({ r, g, b }: Rgb) {
  return `#${[r, g, b].map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, "0")).join("")}`
}

function rgbToHsv({ r, g, b }: Rgb): Hsv {
  const red = r / 255
  const green = g / 255
  const blue = b / 255
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)
  const delta = max - min
  let h = 0
  if (delta !== 0) {
    if (max === red) h = ((green - blue) / delta) % 6
    else if (max === green) h = (blue - red) / delta + 2
    else h = (red - green) / delta + 4
    h *= 60
    if (h < 0) h += 360
  }
  return { h, s: max === 0 ? 0 : delta / max, v: max }
}

function hsvToRgb({ h, s, v }: Hsv): Rgb {
  const chroma = v * s
  const hue = (h % 360) / 60
  const x = chroma * (1 - Math.abs((hue % 2) - 1))
  const match = v - chroma
  let red = 0
  let green = 0
  let blue = 0
  if (hue < 1) [red, green, blue] = [chroma, x, 0]
  else if (hue < 2) [red, green, blue] = [x, chroma, 0]
  else if (hue < 3) [red, green, blue] = [0, chroma, x]
  else if (hue < 4) [red, green, blue] = [0, x, chroma]
  else if (hue < 5) [red, green, blue] = [x, 0, chroma]
  else [red, green, blue] = [chroma, 0, x]
  return {
    r: Math.round((red + match) * 255),
    g: Math.round((green + match) * 255),
    b: Math.round((blue + match) * 255),
  }
}

function clampChannel(value: string) {
  if (value.trim() === "") return null
  const next = Number(value)
  if (!Number.isFinite(next)) return null
  return Math.max(0, Math.min(255, Math.round(next)))
}

export function HexColorInput({
  value,
  onChange,
  className,
  id,
  "aria-label": ariaLabel = "Hex colour",
}: {
  value: string
  onChange: (color: string) => void
  className?: string
  id?: string
  "aria-label"?: string
}) {
  const committed = normalizeHex(value)
  const [draft, setDraft] = useState(committed.toUpperCase())
  const focused = useRef(false)
  const lastCommitted = useRef(committed)

  useEffect(() => {
    if (lastCommitted.current !== committed) {
      lastCommitted.current = committed
      setDraft(committed.toUpperCase())
      return
    }
    if (!focused.current) setDraft(committed.toUpperCase())
  }, [committed])

  const applyDraft = (raw: string, commitShort: boolean) => {
    const parsed = parseHexColor(raw)
    if (!parsed) return false
    const digits = raw.trim().replace(/^#/, "")
    if (digits.length === 3 && !commitShort) return false
    if (parsed !== committed) onChange(parsed)
    return true
  }

  return (
    <Input
      id={id}
      aria-label={ariaLabel}
      spellCheck={false}
      autoComplete="off"
      value={draft}
      onFocus={() => {
        focused.current = true
      }}
      onChange={(event) => {
        const next = event.target.value
        setDraft(next)
        applyDraft(next, false)
      }}
      onBlur={() => {
        focused.current = false
        const parsed = parseHexColor(draft)
        if (parsed) {
          if (parsed !== committed) onChange(parsed)
          setDraft(parsed.toUpperCase())
          return
        }
        setDraft(committed.toUpperCase())
      }}
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key === "Enter") event.currentTarget.blur()
      }}
      className={className ?? "h-8 px-2 font-mono text-xs uppercase"}
    />
  )
}

export function StudioColorPicker({
  value,
  onChange,
  onCommit,
}: {
  value: string
  onChange: (color: string) => void
  onCommit?: () => void
}) {
  const hex = normalizeHex(value)
  const [hsv, setHsv] = useState<Hsv>(() => rgbToHsv(hexToRgb(hex)))
  const [rgbDraft, setRgbDraft] = useState<Record<keyof Rgb, string>>(() => {
    const rgb = hexToRgb(hex)
    return { r: String(rgb.r), g: String(rgb.g), b: String(rgb.b) }
  })
  const hsvRef = useRef(hsv)
  hsvRef.current = hsv

  useEffect(() => {
    const next = rgbToHsv(hexToRgb(hex))
    setHsv((current) => (current.s === 0 ? { ...next, h: current.h } : next))
    const rgb = hexToRgb(hex)
    setRgbDraft({ r: String(rgb.r), g: String(rgb.g), b: String(rgb.b) })
  }, [hex])

  const commitHsv = (next: Hsv) => {
    setHsv(next)
    const rgb = hsvToRgb(next)
    setRgbDraft({ r: String(rgb.r), g: String(rgb.g), b: String(rgb.b) })
    onChange(rgbToHex(rgb))
  }

  const commitRgb = (channel: keyof Rgb, raw: string) => {
    setRgbDraft((current) => ({ ...current, [channel]: raw }))
    const parsed = clampChannel(raw)
    if (parsed == null) return
    const rgb = { ...hexToRgb(rgbToHex(hsvToRgb(hsvRef.current))), [channel]: parsed }
    const nextHex = rgbToHex(rgb)
    setHsv(rgbToHsv(rgb))
    onChange(nextHex)
  }

  const preview = rgbToHex(hsvToRgb(hsv))
  const hueColor = rgbToHex(hsvToRgb({ h: hsv.h, s: 1, v: 1 }))

  return (
    <Popover onOpenChange={(open) => { if (!open) onCommit?.() }}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Text colour"
          className="size-8 shrink-0 overflow-hidden p-0.5"
        >
          <span className="block size-full rounded-[4px] border border-black/10" style={{ background: hex }} />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="bottom"
        align="end"
        sideOffset={12}
        collisionPadding={16}
        avoidCollisions
        sticky="partial"
        className="z-50 max-h-[var(--radix-popover-content-available-height)] w-[min(16.5rem,calc(100vw-2rem))] overflow-y-auto p-3"
        onOpenAutoFocus={(event) => event.preventDefault()}
      >
        <div className="space-y-3">
          <SaturationField hsv={hsv} hueColor={hueColor} onChange={commitHsv} onCommit={onCommit} />
          <HueField hue={hsv.h} onChange={(h) => commitHsv({ ...hsvRef.current, h })} onCommit={onCommit} />
          <div className="flex items-center gap-2">
            <span
              aria-label="Current colour"
              className="size-8 shrink-0 rounded-md border"
              style={{ background: preview }}
            />
            <HexColorInput
              value={hex}
              onChange={onChange}
              className="h-8 min-w-0 flex-1 px-2 font-mono text-xs uppercase"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(["r", "g", "b"] as const).map((channel) => (
              <label key={channel} className="space-y-1">
                <span className="text-[11px] font-medium uppercase text-muted-foreground">{channel}</span>
                <Input
                  aria-label={`${channel.toUpperCase()} value`}
                  inputMode="numeric"
                  value={rgbDraft[channel]}
                  onChange={(event) => commitRgb(channel, event.target.value)}
                  onKeyDown={(event) => event.stopPropagation()}
                  onBlur={() => {
                    const rgb = hexToRgb(preview)
                    setRgbDraft({ r: String(rgb.r), g: String(rgb.g), b: String(rgb.b) })
                    onCommit?.()
                  }}
                  className="h-8 px-2 text-center text-xs"
                />
              </label>
            ))}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function SaturationField({
  hsv,
  hueColor,
  onChange,
  onCommit,
}: {
  hsv: Hsv
  hueColor: string
  onChange: (next: Hsv) => void
  onCommit?: () => void
}) {
  const ref = useRef<HTMLDivElement>(null)

  const hsvRef = useRef(hsv)
  hsvRef.current = hsv

  const update = (event: PointerEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || rect.height === 0) return
    const s = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    const v = Math.min(1, Math.max(0, 1 - (event.clientY - rect.top) / rect.height))
    onChange({ ...hsvRef.current, s, v })
  }

  return (
    <div
      ref={ref}
      role="slider"
      aria-label="Saturation and brightness"
      aria-valuetext={`${Math.round(hsv.s * 100)}% saturation, ${Math.round(hsv.v * 100)}% brightness`}
      tabIndex={0}
      className="relative h-32 w-full cursor-crosshair touch-none rounded-md border"
      style={{
        background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, ${hueColor})`,
      }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        update(event)
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) update(event)
      }}
      onPointerUp={() => onCommit?.()}
      onPointerCancel={() => onCommit?.()}
    >
      <span
        className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
        style={{ left: `${hsv.s * 100}%`, top: `${(1 - hsv.v) * 100}%` }}
      />
    </div>
  )
}

function HueField({ hue, onChange, onCommit }: { hue: number; onChange: (hue: number) => void; onCommit?: () => void }) {
  const ref = useRef<HTMLDivElement>(null)

  const update = (event: PointerEvent<HTMLDivElement>) => {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return
    const next = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)) * 360
    onChange(next)
  }

  return (
    <div
      ref={ref}
      role="slider"
      aria-label="Hue"
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={Math.round(hue)}
      tabIndex={0}
      className="relative h-3 w-full cursor-pointer touch-none rounded-full border"
      style={{
        background: "linear-gradient(to right, #f00, #ff0, #0f0, #0ff, #00f, #f0f, #f00)",
      }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        update(event)
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) update(event)
      }}
      onPointerUp={() => onCommit?.()}
      onPointerCancel={() => onCommit?.()}
    >
      <span
        className="pointer-events-none absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow"
        style={{ left: `${(hue / 360) * 100}%`, background: rgbToHex(hsvToRgb({ h: hue, s: 1, v: 1 })) }}
      />
    </div>
  )
}
