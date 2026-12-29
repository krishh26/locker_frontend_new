export type XmlNode = {
  name: string
  attrs: Record<string, string>
  children: XmlNode[]
  text: string
}

function localName(name: string): string {
  const index = name.indexOf(":")
  return index >= 0 ? name.slice(index + 1) : name
}

function decodeXml(value: string): string {
  return value
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code: string) => String.fromCharCode(parseInt(code, 16)))
}

function parseAttrs(source: string): Record<string, string> {
  const attrs: Record<string, string> = {}
  const pattern = /([^\s=]+)\s*=\s*("([^"]*)"|'([^']*)')/g
  let match: RegExpExecArray | null
  while ((match = pattern.exec(source))) {
    const value = decodeXml(match[3] ?? match[4] ?? "")
    attrs[match[1]] = value
    attrs[localName(match[1])] = value
  }
  return attrs
}

/** Minimal XML parser for Office Open XML. Ignores comments, declarations, and processing instructions. */
export function parseXml(xml: string): XmlNode | null {
  const root: XmlNode = { name: "#document", attrs: {}, children: [], text: "" }
  const stack: XmlNode[] = [root]
  const token = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!\[CDATA\[([\s\S]*?)\]\]>|<\/?([A-Za-z_][\w:.-]*)([^>]*)>|([^<]+)/g
  let match: RegExpExecArray | null
  while ((match = token.exec(xml))) {
    if (match[0].startsWith("<!--") || match[0].startsWith("<?")) continue
    if (match[1] != null) {
      stack[stack.length - 1].text += match[1]
      continue
    }
    if (match[2]) {
      const name = localName(match[2])
      const rawAttrs = match[3] ?? ""
      const closing = match[0].startsWith("</")
      const selfClosing = /\/\s*$/.test(rawAttrs) || match[0].endsWith("/>")
      if (closing) {
        if (stack.length > 1) stack.pop()
        continue
      }
      const node: XmlNode = { name, attrs: parseAttrs(rawAttrs), children: [], text: "" }
      stack[stack.length - 1].children.push(node)
      if (!selfClosing) stack.push(node)
      continue
    }
    if (match[4]) {
      stack[stack.length - 1].text += decodeXml(match[4])
    }
  }
  return root.children[0] ?? null
}

export function child(node: XmlNode | null | undefined, name: string): XmlNode | undefined {
  return node?.children.find((item) => item.name === name)
}

export function childrenNamed(node: XmlNode | null | undefined, name: string): XmlNode[] {
  return node?.children.filter((item) => item.name === name) ?? []
}

export function findAll(node: XmlNode | null | undefined, name: string, out: XmlNode[] = []): XmlNode[] {
  if (!node) return out
  if (node.name === name) out.push(node)
  for (const childNode of node.children) findAll(childNode, name, out)
  return out
}

export function attrNumber(node: XmlNode | undefined, name: string, fallback = 0): number {
  const raw = node?.attrs[name]
  const value = raw == null ? NaN : Number(raw)
  return Number.isFinite(value) ? value : fallback
}
