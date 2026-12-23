"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { STUDIO_FONTS } from "../lib/fonts"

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
  const options = (STUDIO_FONTS as readonly string[]).includes(value) ? STUDIO_FONTS : [value, ...STUDIO_FONTS]
  const toolbar = variant === "toolbar"

  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label="Font"
        size={toolbar ? "default" : "sm"}
        iconClassName={toolbar ? "hidden" : undefined}
        className={cn(
          toolbar
            ? "!h-8 w-[5.5rem] min-w-0 max-w-[8rem] shrink items-center justify-start gap-1 overflow-visible rounded-md border border-border/70 bg-background px-2 py-0 text-xs text-foreground shadow-none hover:bg-accent hover:text-accent-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-[state=open]:bg-accent data-[state=open]:text-accent-foreground disabled:pointer-events-none disabled:opacity-50 sm:w-28 md:w-32 md:shrink-0 dark:border-input/70 dark:bg-input/30 dark:hover:bg-accent/50 [&>svg]:hidden"
            : "h-8",
          className
        )}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="start" collisionPadding={8}>
        {options.map((font) => (
          <SelectItem key={font} value={font} style={{ fontFamily: font }}>
            {font}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
