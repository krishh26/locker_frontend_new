import { describe, expect, it } from "vitest"
import type { StudioDocument } from "./document"
import { commit, createHistory, redo, undo } from "./history"
import { nextSaveAfterFailure } from "./save-queue"

const doc = (name: string): StudioDocument => ({
  schemaVersion: 1,
  id: "doc",
  name,
  pages: [{ id: "p", name: "Page 1", width: 794, height: 1123, background: "#ffffff", elements: [] }],
})

describe("save failure", () => {
  it("retries a newer snapshot after a network failure", () => {
    const failed = doc("a")
    const newer = doc("b")
    expect(nextSaveAfterFailure(newer, failed, 500)).toEqual({ state: "saving", retry: newer })
  })

  it("stops on a revision conflict", () => {
    expect(nextSaveAfterFailure(doc("b"), doc("a"), 409).state).toBe("conflict")
  })

  it("keeps history bounded and reversible", () => {
    let history = createHistory(doc("0"))
    for (let index = 1; index <= 60; index += 1) history = commit(history, doc(String(index)))
    expect(history.past.length).toBe(50)
    expect(history.present.name).toBe("60")
    history = undo(history)
    expect(history.present.name).toBe("59")
    history = redo(history)
    expect(history.present.name).toBe("60")
  })
})
