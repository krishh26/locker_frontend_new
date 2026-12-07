import type { StudioDocument } from "./document"

export function nextSaveAfterFailure(queued: StudioDocument | null, failed: StudioDocument, status: number) {
  if (status === 409) return { state: "conflict" as const, retry: null }
  if (queued && queued !== failed) return { state: "saving" as const, retry: queued }
  return { state: "error" as const, retry: null }
}
