import { describe, expect, it } from "vitest"
import { formatTextContent } from "./text-format"

describe("studio text format", () => {
  it("applies case and list markers without changing empty lines", () => {
    expect(formatTextContent({ text: "Hello world", textCase: "uppercase", listStyle: "none" })).toBe("HELLO WORLD")
    expect(formatTextContent({ text: "One\n\nTwo", textCase: "none", listStyle: "numbered" })).toBe("1. One\n\n2. Two")
    expect(formatTextContent({ text: "• Already", textCase: "none", listStyle: "bullet" })).toBe("• Already")
  })
})
