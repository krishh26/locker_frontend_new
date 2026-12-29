"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Search } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import { useListStudioAssetsQuery } from "@/store/api/studio/studioApi"
import type { StudioPage } from "../lib/document"
import {
  DEFAULT_SOLID_COLORS,
  GRADIENT_PRESETS,
  collectDesignImageSources,
  extractDesignColors,
  extractPhotoPalette,
  parseBackgroundHex,
  parseRgbChannel,
  readBrandBackgroundColors,
  readRecentBackgroundColors,
  rememberBackgroundColor,
  rgbToBackgroundHex,
  searchBackgroundColors,
} from "../lib/background"
import { HexColorInput, StudioColorPicker } from "./studio-color-picker"

function Swatch({
  color,
  active,
  label,
  onClick,
}: {
  color: string
  active: boolean
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={label}
      className={cn(
        "size-8 rounded-md border border-black/10 transition hover:scale-[1.04] hover:shadow-sm",
        active && "ring-2 ring-primary ring-offset-1",
      )}
      style={{ background: color }}
      onClick={onClick}
    />
  )
}

export function StudioBackgroundPanel({
  pages,
  background,
  backgroundImage,
  backgroundFit,
  gradientFrom,
  gradientTo,
  uploading,
  onPaint,
  onPaintPreview,
  onPaintCommit,
  onGradient,
  onGradientPreview,
  onGradientCommit,
  onFit,
  onUpload,
  onPickAsset,
  onReset,
}: {
  pages: StudioPage[]
  background: string
  backgroundImage?: string
  backgroundFit?: "fill" | "contain" | "cover"
  gradientFrom?: string
  gradientTo?: string
  uploading: boolean
  onPaint: (color: string) => void
  onPaintPreview: (color: string) => void
  onPaintCommit: () => void
  onGradient: (from: string, to: string) => void
  onGradientPreview: (from: string, to: string) => void
  onGradientCommit: () => void
  onFit: (fit: "fill" | "contain" | "cover") => void
  onUpload: () => void
  onPickAsset: (url: string) => void
  onReset: () => void
}) {
  const [tab, setTab] = useState<"colours" | "images">("colours")
  const [query, setQuery] = useState("")
  const [seeAll, setSeeAll] = useState(false)
  const [recentColors, setRecentColors] = useState<string[]>([])
  const [brandColors, setBrandColors] = useState<string[]>([])
  const [photoColors, setPhotoColors] = useState<string[]>([])
  const [rgb, setRgb] = useState({ r: "255", g: "255", b: "255" })
  const [rgbError, setRgbError] = useState<string | null>(null)
  const [customFrom, setCustomFrom] = useState(gradientFrom ?? "#1d4ed8")
  const [customTo, setCustomTo] = useState(gradientTo ?? "#dbeafe")
  const previewing = useRef(false)
  const { data, isLoading, isError, refetch } = useListStudioAssetsQuery({ limit: 24 })
  const assets = data?.data.items ?? []
  const current = parseBackgroundHex(background) ?? "#ffffff"
  const lastPreview = useRef(current)
  const designColors = useMemo(() => extractDesignColors({ pages }), [pages])
  const searchResults = useMemo(() => searchBackgroundColors(query), [query])
  const searchHex = parseBackgroundHex(query)

  useEffect(() => {
    setRecentColors(readRecentBackgroundColors())
    setBrandColors(readBrandBackgroundColors())
  }, [])

  useEffect(() => {
    const parsed = parseBackgroundHex(background)
    if (!parsed) return
    setRgb({
      r: String(Number.parseInt(parsed.slice(1, 3), 16)),
      g: String(Number.parseInt(parsed.slice(3, 5), 16)),
      b: String(Number.parseInt(parsed.slice(5, 7), 16)),
    })
    setRgbError(null)
  }, [background])

  useEffect(() => {
    if (gradientFrom) setCustomFrom(gradientFrom)
    if (gradientTo) setCustomTo(gradientTo)
  }, [gradientFrom, gradientTo])

  useEffect(() => {
    let cancelled = false
    const sources = collectDesignImageSources({ pages })
    void Promise.all(sources.map((src) => extractPhotoPalette(src))).then((palettes) => {
      if (cancelled) return
      setPhotoColors([...new Set(palettes.flat())].slice(0, 8))
    })
    return () => {
      cancelled = true
    }
  }, [pages])

  const paint = (color: string) => {
    const parsed = parseBackgroundHex(color)
    if (!parsed) return
    onPaint(parsed)
    setRecentColors(rememberBackgroundColor(parsed))
  }

  const preview = (color: string) => {
    const parsed = parseBackgroundHex(color)
    if (!parsed) return
    previewing.current = true
    lastPreview.current = parsed
    onPaintPreview(parsed)
  }

  const commitPreview = () => {
    if (!previewing.current) return
    previewing.current = false
    onPaintCommit()
    setRecentColors(rememberBackgroundColor(lastPreview.current))
  }

  const applyRgb = () => {
    const r = parseRgbChannel(rgb.r)
    const g = parseRgbChannel(rgb.g)
    const b = parseRgbChannel(rgb.b)
    if (r == null || g == null || b == null) {
      setRgbError("RGB values must be whole numbers from 0 to 255.")
      return
    }
    setRgbError(null)
    paint(rgbToBackgroundHex(r, g, b))
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1">
        <button
          type="button"
          className={cn("rounded-md px-2 py-1.5 text-xs font-medium", tab === "colours" ? "bg-white shadow-sm" : "text-muted-foreground")}
          onClick={() => setTab("colours")}
        >
          Colours
        </button>
        <button
          type="button"
          className={cn("rounded-md px-2 py-1.5 text-xs font-medium", tab === "images" ? "bg-white shadow-sm" : "text-muted-foreground")}
          onClick={() => setTab("images")}
        >
          Images
        </button>
      </div>

      {tab === "colours" ? (
        <div className="space-y-5">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder='Try "blue" or "#00c4cc"'
              aria-label="Search colours"
              className="h-9 pl-8"
            />
          </label>

          {query.trim() ? (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Search results</p>
              <div className="flex flex-wrap gap-2">
                {searchHex ? (
                  <Swatch color={searchHex} active={current === searchHex} label={searchHex} onClick={() => paint(searchHex)} />
                ) : null}
                {searchResults.map((item) => (
                  <Swatch key={item.hex} color={item.hex} active={current === item.hex} label={`${item.name} ${item.hex}`} onClick={() => paint(item.hex)} />
                ))}
              </div>
              {!searchHex && searchResults.length === 0 ? (
                <p className="text-xs text-muted-foreground">No matching colours. Enter a valid HEX code to use a custom colour.</p>
              ) : null}
            </div>
          ) : null}

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Background colours</p>
            <div className="flex items-center gap-2">
              <div onPointerUp={commitPreview} onPointerCancel={commitPreview}>
                <StudioColorPicker value={current} onChange={preview} onCommit={commitPreview} />
              </div>
              <HexColorInput value={current} onChange={paint} aria-label="Background hex" className="h-8 min-w-0 flex-1 px-2 font-mono text-xs uppercase" />
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(["r", "g", "b"] as const).map((channel) => (
                <label key={channel} className="space-y-1 text-[11px] uppercase text-muted-foreground">
                  {channel}
                  <Input
                    value={rgb[channel]}
                    inputMode="numeric"
                    aria-label={`Background ${channel.toUpperCase()}`}
                    onChange={(event) => setRgb((currentRgb) => ({ ...currentRgb, [channel]: event.target.value }))}
                    onBlur={applyRgb}
                    className="h-8"
                  />
                </label>
              ))}
            </div>
            {rgbError ? <p className="mt-1 text-xs text-destructive">{rgbError}</p> : null}
          </div>

          {recentColors.length ? (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Recently used</p>
              <div className="flex flex-wrap gap-2">
                {recentColors.map((color) => (
                  <Swatch key={color} color={color} active={current === color} label={color} onClick={() => paint(color)} />
                ))}
              </div>
            </div>
          ) : null}

          {designColors.length ? (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Colours in this design</p>
              <div className="flex flex-wrap gap-2">
                {designColors.map((color) => (
                  <Swatch key={color} color={color} active={current === color} label={color} onClick={() => paint(color)} />
                ))}
              </div>
            </div>
          ) : null}

          {photoColors.length ? (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Photo colours</p>
              <div className="flex flex-wrap gap-2">
                {photoColors.map((color) => (
                  <Swatch key={color} color={color} active={current === color} label={color} onClick={() => paint(color)} />
                ))}
              </div>
            </div>
          ) : null}

          {brandColors.length ? (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Brand colours</p>
              <div className="flex flex-wrap gap-2">
                {brandColors.map((color) => (
                  <Swatch key={color} color={color} active={current === color} label={`Brand ${color}`} onClick={() => paint(color)} />
                ))}
              </div>
            </div>
          ) : null}

          <div>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Default solid colours</p>
              <button type="button" className="text-xs font-medium text-primary" onClick={() => setSeeAll((value) => !value)}>
                {seeAll ? "Show less" : "See all"}
              </button>
            </div>
            {seeAll ? Object.entries(DEFAULT_SOLID_COLORS).map(([name, colors]) => (
              <div key={name} className="mb-2">
                <p className="mb-1 text-[11px] capitalize text-muted-foreground">{name}</p>
                <div className="flex flex-wrap gap-2">
                  {colors.map((color) => (
                    <Swatch key={color} color={color} active={current === color && !gradientFrom} label={color} onClick={() => paint(color)} />
                  ))}
                </div>
              </div>
            )) : (
              <div className="flex flex-wrap gap-2">
                {[
                  ...DEFAULT_SOLID_COLORS.neutral.slice(0, 3),
                  ...DEFAULT_SOLID_COLORS.warm.slice(0, 2),
                  ...DEFAULT_SOLID_COLORS.cool.slice(0, 2),
                  ...DEFAULT_SOLID_COLORS.vibrant.slice(0, 2),
                ].map((color) => (
                  <Swatch key={color} color={color} active={current === color && !gradientFrom} label={color} onClick={() => paint(color)} />
                ))}
              </div>
            )}
          </div>

          <div>
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Default gradient colours</p>
            <div className="grid grid-cols-3 gap-2">
              {GRADIENT_PRESETS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  aria-label={item.label}
                  aria-pressed={gradientFrom === item.from && gradientTo === item.to}
                  className={cn(
                    "h-10 rounded-md border border-black/10",
                    gradientFrom === item.from && gradientTo === item.to && "ring-2 ring-primary ring-offset-1",
                  )}
                  style={{ background: `linear-gradient(160deg, ${item.from}, ${item.to})` }}
                  onClick={() => onGradient(item.from, item.to)}
                />
              ))}
            </div>
            <div className="mt-3 space-y-2 rounded-lg border border-black/5 p-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Custom gradient</p>
              <div className="flex items-center gap-2" onPointerUp={onGradientCommit} onPointerCancel={onGradientCommit}>
                <StudioColorPicker
                  value={parseBackgroundHex(customFrom) ?? "#1d4ed8"}
                  onChange={(color) => {
                    setCustomFrom(color)
                    onGradientPreview(color, customTo)
                  }}
                  onCommit={onGradientCommit}
                />
                <StudioColorPicker
                  value={parseBackgroundHex(customTo) ?? "#dbeafe"}
                  onChange={(color) => {
                    setCustomTo(color)
                    onGradientPreview(customFrom, color)
                  }}
                  onCommit={onGradientCommit}
                />
                <span
                  className="h-8 min-w-0 flex-1 rounded-md border"
                  style={{ background: `linear-gradient(90deg, ${customFrom}, ${customTo})` }}
                />
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <Button className="w-full" onClick={onUpload} disabled={uploading}>
            {uploading ? "Uploading…" : "Upload image"}
          </Button>
          {isLoading ? <p className="text-sm text-muted-foreground">Loading images…</p> : null}
          {isError ? (
            <div className="space-y-2">
              <p className="text-sm text-destructive">Could not load your image library.</p>
              <Button size="sm" variant="outline" onClick={() => void refetch()}>Try again</Button>
            </div>
          ) : null}
          {!isLoading && !isError && assets.length === 0 ? (
            <p className="text-sm text-muted-foreground">No uploaded images yet. Upload an image to use it as a page background.</p>
          ) : null}
          <div className="grid grid-cols-3 gap-2">
            {assets.map((asset) => (
              <button
                key={asset.id}
                type="button"
                aria-label={`Use ${asset.filename} as background`}
                className={cn(
                  "aspect-square overflow-hidden rounded-md border bg-muted",
                  backgroundImage === asset.url && "ring-2 ring-primary",
                )}
                onClick={() => onPickAsset(asset.url)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={asset.url} alt="" className="size-full object-cover" />
              </button>
            ))}
          </div>
          {backgroundImage ? (
            <div className="grid grid-cols-3 gap-2">
              <Button variant={backgroundFit === "cover" || !backgroundFit ? "default" : "outline"} size="sm" onClick={() => onFit("cover")}>Cover</Button>
              <Button variant={backgroundFit === "contain" ? "default" : "outline"} size="sm" onClick={() => onFit("contain")}>Contain</Button>
              <Button variant={backgroundFit === "fill" ? "default" : "outline"} size="sm" onClick={() => onFit("fill")}>Fill</Button>
            </div>
          ) : null}
        </div>
      )}

      <Button variant="secondary" className="w-full" onClick={onReset}>Reset background</Button>
    </div>
  )
}
