import type { TextElement } from "./document"

const LIST_MARKER = /^(?:[•●▪–\-*]|\d+[.)])\s+/

export function stripListMarker(line: string) {
  return line.replace(LIST_MARKER, "")
}

export function applyTextCase(text: string, textCase: TextElement["textCase"]) {
  if (textCase === "uppercase") return text.toUpperCase()
  if (textCase === "lowercase") return text.toLowerCase()
  if (textCase === "title") {
    return text.replace(/\S+/g, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
  }
  return text
}

export function applyListStyle(text: string, listStyle: TextElement["listStyle"]) {
  if (!listStyle || listStyle === "none") return text
  let numbered = 0
  return text
    .split("\n")
    .map((line) => {
      if (!line.trim()) return line
      const content = stripListMarker(line)
      if (listStyle === "numbered") {
        numbered += 1
        return `${numbered}. ${content}`
      }
      if (listStyle === "dash") return `– ${content}`
      return `• ${content}`
    })
    .join("\n")
}

export function formatTextContent(element: Pick<TextElement, "text" | "textCase" | "listStyle">) {
  return applyListStyle(applyTextCase(element.text, element.textCase), element.listStyle)
}
