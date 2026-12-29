export type CanvaUrlKind = "design" | "shortlink"

export type CanvaUrlParse =
  | {
      ok: true
      href: string
      kind: CanvaUrlKind
      designId: string | null
      shortlinkId: string | null
    }
  | { ok: false; message: string }

const CANVA_HOSTS = new Set(["canva.com", "www.canva.com", "canva.link"])

function isCanvaHost(hostname: string): boolean {
  const host = hostname.toLowerCase()
  if (CANVA_HOSTS.has(host)) return true
  return host.endsWith(".canva.com")
}

/** Validate a pasted Canva URL without fetching it. A public link is not access. */
export function parseCanvaUrl(raw: unknown): CanvaUrlParse {
  if (typeof raw !== "string" || !raw.trim()) {
    return { ok: false, message: "Paste a Canva link." }
  }
  const trimmed = raw.trim()
  if (trimmed.length > 2000) {
    return { ok: false, message: "That Canva link is too long." }
  }

  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return { ok: false, message: "Enter a full Canva URL, including https://." }
  }

  if (url.protocol !== "https:") {
    return { ok: false, message: "Canva links must use https://." }
  }
  if (url.username || url.password) {
    return { ok: false, message: "Canva links must not include credentials." }
  }
  if (!isCanvaHost(url.hostname)) {
    return { ok: false, message: "Only canva.com and canva.link URLs are accepted." }
  }

  const host = url.hostname.toLowerCase()
  if (host === "canva.link") {
    const shortlinkId = url.pathname.replace(/^\/+/, "").split("/")[0] ?? ""
    if (!/^[A-Za-z0-9_-]{2,80}$/.test(shortlinkId)) {
      return { ok: false, message: "That canva.link short URL is not a valid format." }
    }
    return {
      ok: true,
      href: url.toString(),
      kind: "shortlink",
      designId: null,
      shortlinkId,
    }
  }

  const designMatch = url.pathname.match(/^\/design\/([A-Za-z0-9_-]{6,80})(?:\/|$)/)
  if (designMatch) {
    return {
      ok: true,
      href: url.toString(),
      kind: "design",
      designId: designMatch[1],
      shortlinkId: null,
    }
  }

  const shortDesignMatch = url.pathname.match(/^\/d\/([A-Za-z0-9_-]{2,80})(?:\/|$)/)
  if (shortDesignMatch) {
    return {
      ok: true,
      href: url.toString(),
      kind: "design",
      designId: shortDesignMatch[1],
      shortlinkId: null,
    }
  }

  return {
    ok: false,
    message: "Use a Canva design URL such as https://www.canva.com/design/… or a canva.link short URL.",
  }
}
