"use client"

import { useEffect, useState, type ComponentProps } from "react"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"

function useFinePointer() {
  const [fine, setFine] = useState(false)
  useEffect(() => {
    const media = window.matchMedia("(hover: hover) and (pointer: fine)")
    const update = () => setFine(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])
  return fine
}

type Props = ComponentProps<typeof Button> & {
  label: string
  side?: "top" | "right" | "bottom" | "left"
}

export function StudioIconButton({ label, side = "bottom", children, className, ...props }: Props) {
  const fine = useFinePointer()
  return (
    <Tooltip delayDuration={400}>
      <TooltipTrigger asChild>
        <Button size="icon" variant="ghost" aria-label={label} className={className ?? "size-8 rounded-lg hover:bg-slate-100"} {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      {fine ? (
        <TooltipContent side={side} sideOffset={8}>
          {label}
        </TooltipContent>
      ) : null}
    </Tooltip>
  )
}
