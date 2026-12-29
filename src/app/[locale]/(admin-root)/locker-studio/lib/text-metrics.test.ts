import { describe, expect, it } from "vitest"
import { createTextElement } from "./document"
import { fittedTextPatch, measureTextFrame, minTextBoxWidth, textLayoutChanged, textResizeBox } from "./text-metrics"

describe("studio text metrics", () => {
  it("sizes a single line to the Konva line box, not the oversized frame", () => {
    const element = createTextElement({
      text: "Add a text box",
      fontSize: 24,
      fontFamily: "Arial",
      fontStyle: "normal",
      width: 360,
      height: 64,
      lineHeight: 1,
      padding: 0,
    })
    const frame = measureTextFrame(element)
    expect(frame.width).toBe(360)
    expect(frame.height).toBe(24)
    expect(frame.height).toBeLessThan(element.height)
  })

  it("grows height for wrapped and multiline text", () => {
    const single = measureTextFrame(createTextElement({
      text: "Hello",
      fontSize: 20,
      width: 400,
      height: 80,
      lineHeight: 1,
    }))
    const wrapped = measureTextFrame(createTextElement({
      text: "Hello there wrapping words",
      fontSize: 20,
      width: 80,
      height: 80,
      lineHeight: 1,
    }))
    const multiline = measureTextFrame(createTextElement({
      text: "Hello\nthere",
      fontSize: 20,
      width: 400,
      height: 80,
      lineHeight: 1,
    }))
    expect(wrapped.height).toBeGreaterThan(single.height)
    expect(multiline.height).toBe(40)
  })

  it("includes padding and line height in the measured box", () => {
    const plain = measureTextFrame(createTextElement({ text: "Hi", fontSize: 16, width: 200, height: 80, padding: 0, lineHeight: 1 }))
    const padded = measureTextFrame(createTextElement({ text: "Hi", fontSize: 16, width: 200, height: 80, padding: 8, lineHeight: 1 }))
    const leading = measureTextFrame(createTextElement({ text: "Hi", fontSize: 16, width: 200, height: 80, padding: 0, lineHeight: 1.5 }))
    expect(padded.height).toBe(plain.height + 16)
    expect(leading.height).toBe(24)
  })

  it("fits nowrap text to glyph width", () => {
    const frame = measureTextFrame(createTextElement({
      text: "Hi",
      fontSize: 20,
      width: 400,
      height: 80,
      wrap: "none",
    }))
    expect(frame.width).toBeLessThan(400)
    expect(frame.width).toBeGreaterThanOrEqual(12)
    expect(frame.height).toBe(20)
  })

  it("only refits when layout properties change", () => {
    const element = createTextElement({ fontSize: 24, width: 360, height: 64 })
    expect(textLayoutChanged({ x: 10 })).toBe(false)
    const patch = fittedTextPatch(element, { text: "Add a text box", fontSize: 24 })
    expect(patch.height).toBeUndefined()
    expect(fittedTextPatch(element, { x: 12, y: 20 })).toEqual({ x: 12, y: 20 })
  })

  it("grows the box when wrapped text would clip, and keeps a taller user box", () => {
    const element = createTextElement({
      text: "Hello",
      fontSize: 20,
      width: 80,
      height: 20,
      lineHeight: 1,
    })
    const grown = fittedTextPatch(element, { text: "Hello there wrapping words" })
    expect(grown.height).toBeGreaterThan(20)
    const tall = createTextElement({ text: "Hello", fontSize: 20, width: 200, height: 120, lineHeight: 1 })
    const resized = fittedTextPatch(tall, { width: 180, height: 120 })
    expect(resized.height).toBe(120)
    expect(resized.width).toBe(180)
  })

  it("wraps phrases at word boundaries and keeps a single word intact", () => {
    const phrase = createTextElement({
      text: "CAR FOR SALE",
      fontSize: 20,
      fontStyle: "normal",
      width: 400,
      height: 20,
      lineHeight: 1,
    })
    const narrow = measureTextFrame({ ...phrase, width: 80 })
    expect(narrow.height).toBeGreaterThan(20)
    expect(narrow.height % 20).toBe(0)

    const hello = createTextElement({
      text: "hello",
      fontSize: 20,
      fontStyle: "normal",
      width: 12,
      height: 20,
      lineHeight: 1,
    })
    const single = measureTextFrame(hello)
    expect(single.height).toBe(20)
    expect(single.width).toBeGreaterThanOrEqual(minTextBoxWidth(hello))
  })

  it("lets corner handles grow width and height, and side handles reflow height", () => {
    const element = createTextElement({
      text: "CAR FOR SALE",
      fontSize: 20,
      fontStyle: "normal",
      width: 200,
      height: 20,
      lineHeight: 1,
    })
    const corner = textResizeBox(element, 260, 140, "bottom-right")
    expect(corner.width).toBe(260)
    expect(corner.height).toBe(140)
    const inward = textResizeBox(element, 80, 18, "bottom-left")
    expect(inward.width).toBe(80)
    expect(inward.height).toBeGreaterThanOrEqual(measureTextFrame({ ...element, width: 80 }).height)
    const side = textResizeBox(element, 80, 400, "middle-right")
    expect(side.width).toBe(80)
    expect(side.height).toBe(measureTextFrame({ ...element, width: 80 }).height)
  })
})
