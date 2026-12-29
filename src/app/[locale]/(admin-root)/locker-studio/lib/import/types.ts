import type { StudioDocument } from "../document"

export type StudioImportFormat = "locker-studio-json" | "svg" | "pptx" | "unsupported"

export type StudioImportSummary = {
  format: StudioImportFormat
  pageCount: number
  textCount: number
  imageCount: number
  shapeCount: number
  width: number
  height: number
  warnings: string[]
}

export type StudioImportResult = {
  document: StudioDocument
  summary: StudioImportSummary
}

export type StudioImportError = {
  message: string
  details?: string[]
}

export const MAX_IMPORT_BYTES = 8 * 1024 * 1024
