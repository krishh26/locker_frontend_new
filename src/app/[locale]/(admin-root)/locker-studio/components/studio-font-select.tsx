"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { STUDIO_FONTS } from "../lib/fonts"

export function StudioFontSelect({
  value,
  onChange,
  className,
}: {
  value: string
  onChange: (fontFamily: string) => void
  className?: string
}) {
  const options = (STUDIO_FONTS as readonly string[]).includes(value) ? STUDIO_FONTS : [value, ...STUDIO_FONTS]
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger aria-label="Font" className={className ?? "h-8"}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((font) => (
          <SelectItem key={font} value={font} style={{ fontFamily: font }}>
            {font}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
