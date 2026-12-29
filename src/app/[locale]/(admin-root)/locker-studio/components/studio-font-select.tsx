"use client"

import { useEffect, useMemo, useState } from "react"
import { Check, ChevronDown, Loader2, Search } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { useListStudioFontsQuery } from "@/store/api/studio/studioApi"
import { loadStudioFont, isStudioFontReady } from "../lib/font-loader"
import {
  FONT_CATEGORIES,
  findLocalFont,
  readRecentFonts,
  rememberRecentFont,
  searchLocalFonts,
  type FontCategory,
  type StudioFont,
} from "../lib/fonts"

function FontRow({
  font,
  selected,
  loading,
  onPreview,
  onSelect,
}: {
  font: StudioFont
  selected: boolean
  loading: boolean
  onPreview: () => void
  onSelect: () => void
}) {
  const local = font.source !== "google"
  const ready = local || isStudioFontReady(font.family)
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        "flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-accent",
        selected && "bg-accent",
      )}
      onMouseEnter={onPreview}
      onFocus={onPreview}
      onClick={onSelect}
    >
      <span className="min-w-0 flex-1 truncate text-sm" style={{ fontFamily: ready ? `"${font.family}", sans-serif` : undefined }}>
        {font.family}
      </span>
      <span className="shrink-0 text-[10px] uppercase tracking-wide text-muted-foreground">
        {font.source === "google" ? (ready ? "Loaded" : "Google") : "Local"}
      </span>
      {loading ? <Loader2 className="size-3.5 animate-spin text-muted-foreground" /> : null}
      {selected ? <Check className="size-3.5 text-primary" /> : null}
    </button>
  )
}

export function StudioFontSelect({
  value,
  onChange,
  className,
  variant = "field",
}: {
  value: string
  onChange: (fontFamily: string) => void
  className?: string
  variant?: "field" | "toolbar"
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<FontCategory | "all">("all")
  const [recent, setRecent] = useState<string[]>([])
  const [loadingFamily, setLoadingFamily] = useState<string | null>(null)
  const [previewFamily, setPreviewFamily] = useState(value)
  const { data, isFetching, isError } = useListStudioFontsQuery(
    { q: query, category: category === "all" ? undefined : category },
    { skip: !open },
  )
  const toolbar = variant === "toolbar"
  const googleConfigured = data?.data.configured === true
  const googleFonts = data?.data.items ?? []

  useEffect(() => {
    if (open) setRecent(readRecentFonts())
  }, [open])

  const localFonts = useMemo(() => searchLocalFonts(query, category), [query, category])
  const recommended = useMemo(
    () => localFonts.filter((font) => font.popular).slice(0, 8),
    [localFonts],
  )
  const remoteOnly = googleFonts.filter((font) => !findLocalFont(font.family) && (category === "all" || font.category === category))

  const preview = (font: StudioFont) => {
    setPreviewFamily(font.family)
    void loadStudioFont(font.family)
  }

  const choose = async (font: StudioFont) => {
    setLoadingFamily(font.family)
    const loaded = await loadStudioFont(font.family)
    setLoadingFamily(null)
    if (!loaded) {
      toast.error(`Could not load ${font.family}. The previous font was kept.`)
      return
    }
    setRecent(rememberRecentFont(font.family))
    onChange(font.family)
    setOpen(false)
  }

  const recentFonts = recent
    .map((family) => findLocalFont(family) ?? googleFonts.find((font) => font.family === family))
    .filter((font): font is StudioFont => Boolean(font))

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label="Font"
          className={cn(
            toolbar
              ? "h-8 w-[5.5rem] min-w-0 max-w-[8rem] shrink justify-between gap-1 rounded-md border-border/70 px-2 text-xs font-normal shadow-none sm:w-28 md:w-32"
              : "h-8 w-full justify-between px-2 text-xs font-normal",
            className,
          )}
        >
          <span className="truncate" style={{ fontFamily: `"${value}", sans-serif` }}>{value}</span>
          <ChevronDown className="size-3.5 shrink-0 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(22rem,calc(100vw-2rem))] p-0" onOpenAutoFocus={(event) => event.preventDefault()}>
        <div className="space-y-2 border-b p-3">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search fonts"
              aria-label="Search fonts"
              className="h-9 pl-8"
            />
          </label>
          <div className="flex flex-wrap gap-1">
            {FONT_CATEGORIES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={cn(
                  "rounded-full border px-2 py-0.5 text-[11px]",
                  category === item.id ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:bg-accent",
                )}
                onClick={() => setCategory(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="truncate text-lg" style={{ fontFamily: `"${previewFamily}", sans-serif` }}>
            {previewFamily}
          </p>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {recentFonts.length && !query ? (
            <section className="mb-2">
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Recently used</p>
              {recentFonts.map((font) => (
                <FontRow
                  key={`recent-${font.family}`}
                  font={font}
                  selected={font.family === value}
                  loading={loadingFamily === font.family}
                  onPreview={() => preview(font)}
                  onSelect={() => void choose(font)}
                />
              ))}
            </section>
          ) : null}
          {recommended.length && !query && category === "all" ? (
            <section className="mb-2">
              <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Recommended</p>
              {recommended.map((font) => (
                <FontRow
                  key={`rec-${font.family}`}
                  font={font}
                  selected={font.family === value}
                  loading={loadingFamily === font.family}
                  onPreview={() => preview(font)}
                  onSelect={() => void choose(font)}
                />
              ))}
            </section>
          ) : null}
          <section>
            <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Local fonts</p>
            {localFonts.map((font) => (
              <FontRow
                key={font.family}
                font={font}
                selected={font.family === value}
                loading={loadingFamily === font.family}
                onPreview={() => preview(font)}
                onSelect={() => void choose(font)}
              />
            ))}
          </section>
          <section className="mt-2">
            <p className="px-2 pb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Google Fonts</p>
            {!googleConfigured ? (
              <p className="px-2 py-2 text-xs text-muted-foreground">
                Google Fonts discovery needs a server API key. Local Fontsource fonts remain available.
              </p>
            ) : null}
            {isFetching ? <p className="px-2 py-2 text-xs text-muted-foreground">Searching Google Fonts…</p> : null}
            {isError ? <p className="px-2 py-2 text-xs text-destructive">Google Fonts could not be reached. Showing local fonts only.</p> : null}
            {remoteOnly.map((font) => (
              <FontRow
                key={`google-${font.family}`}
                font={font}
                selected={font.family === value}
                loading={loadingFamily === font.family}
                onPreview={() => preview(font)}
                onSelect={() => void choose(font)}
              />
            ))}
          </section>
          {localFonts.length === 0 && remoteOnly.length === 0 ? (
            <p className="px-2 py-6 text-center text-sm text-muted-foreground">No matching fonts.</p>
          ) : null}
        </div>
        {findLocalFont(value) ? (
          <div className="border-t px-3 py-2 text-[11px] text-muted-foreground">
            Styles: {findLocalFont(value)?.weights.includes(700) ? "Regular, Bold" : "Regular"}
            {findLocalFont(value)?.italic ? ", Italic" : ""}
          </div>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}
