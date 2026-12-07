import type { StudioDocument } from "./document"

export type HistoryState = {
  past: StudioDocument[]
  present: StudioDocument
  future: StudioDocument[]
}

const LIMIT = 50

export function createHistory(present: StudioDocument): HistoryState {
  return { past: [], present, future: [] }
}

export function commit(history: HistoryState, present: StudioDocument): HistoryState {
  if (present === history.present) return history
  return {
    past: [...history.past, history.present].slice(-LIMIT),
    present,
    future: [],
  }
}

export function undo(history: HistoryState): HistoryState {
  if (history.past.length === 0) return history
  const present = history.past[history.past.length - 1]
  return {
    past: history.past.slice(0, -1),
    present,
    future: [history.present, ...history.future],
  }
}

export function redo(history: HistoryState): HistoryState {
  if (history.future.length === 0) return history
  const [present, ...future] = history.future
  return {
    past: [...history.past, history.present],
    present,
    future,
  }
}
