"use client"

import { useLayoutEffect, useRef, useState, type ReactNode } from "react"
import { createPortal } from "react-dom"

export type ToolbarAnchor = {
  left: number
  top: number
  width: number
  height: number
}

export type ToolbarViewport = {
  left: number
  top: number
  right: number
  bottom: number
  width: number
  height: number
}

const GAP = 10
const PAD = 8

function clamp(value: number, min: number, max: number) {
  if (max < min) return min
  return Math.min(max, Math.max(min, value))
}

export function placeToolbar(anchor: ToolbarAnchor, viewport: ToolbarViewport, size: { width: number; height: number }) {
  const width = Math.min(Math.max(size.width, 1), Math.max(1, viewport.width - PAD * 2))
  const height = Math.max(size.height, 1)
  const minLeft = viewport.left + PAD
  const maxLeft = viewport.right - PAD - width
  const minTop = viewport.top + PAD
  const maxTop = viewport.bottom - PAD - height
  const left = clamp(anchor.left + anchor.width / 2 - width / 2, minLeft, Math.max(minLeft, maxLeft))
  const abovePage = anchor.top - GAP - height
  const top = abovePage >= minTop ? abovePage : minTop
  return {
    left,
    top: clamp(top, minTop, Math.max(minTop, maxTop)),
    width,
  }
}

export function FloatingToolbarFrame({
  anchor,
  viewport,
  measureKey,
  children,
}: {
  anchor: ToolbarAnchor | null
  viewport: ToolbarViewport | null
  measureKey: string
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [mounted, setMounted] = useState(false)

  useLayoutEffect(() => {
    setMounted(true)
  }, [])

  useLayoutEffect(() => {
    const node = ref.current
    if (!node) return
    const update = () => {
      const rect = node.getBoundingClientRect()
      setSize((current) => (
        current.width === rect.width && current.height === rect.height
          ? current
          : { width: rect.width, height: rect.height }
      ))
    }
    update()
    const observer = new ResizeObserver(update)
    observer.observe(node)
    return () => observer.disconnect()
  }, [measureKey, mounted, anchor, viewport])

  if (!mounted || !anchor || !viewport) return null

  const measured = size.width > 0 && size.height > 0
  const placed = placeToolbar(anchor, viewport, measured ? size : { width: Math.min(360, viewport.width - PAD * 2), height: 40 })

  return createPortal(
    <div
      ref={ref}
      className="fixed z-40 w-max"
      style={{
        left: placed.left,
        top: placed.top,
        maxWidth: Math.max(160, viewport.width - PAD * 2),
        visibility: measured ? "visible" : "hidden",
      }}
    >
      {children}
    </div>,
    document.body,
  )
}
