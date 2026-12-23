export type StudioPreferences = {
  defaultZoom: number
  rulers: boolean
  showGuides: boolean
  showMargins: boolean
  snap: boolean
  grid: boolean
}

export const STUDIO_PREFS_KEY = "locker-studio-preferences"

export const DEFAULT_STUDIO_PREFERENCES: StudioPreferences = {
  defaultZoom: 0.6,
  rulers: false,
  showGuides: true,
  showMargins: true,
  snap: true,
  grid: false,
}

export function readStudioPreferences(): StudioPreferences {
  if (typeof window === "undefined") return DEFAULT_STUDIO_PREFERENCES
  try {
    const raw = window.localStorage.getItem(STUDIO_PREFS_KEY)
    if (!raw) return DEFAULT_STUDIO_PREFERENCES
    const parsed = JSON.parse(raw) as Partial<StudioPreferences>
    return {
      defaultZoom: typeof parsed.defaultZoom === "number" ? parsed.defaultZoom : DEFAULT_STUDIO_PREFERENCES.defaultZoom,
      rulers: typeof parsed.rulers === "boolean" ? parsed.rulers : DEFAULT_STUDIO_PREFERENCES.rulers,
      showGuides: typeof parsed.showGuides === "boolean" ? parsed.showGuides : DEFAULT_STUDIO_PREFERENCES.showGuides,
      showMargins: typeof parsed.showMargins === "boolean" ? parsed.showMargins : DEFAULT_STUDIO_PREFERENCES.showMargins,
      snap: typeof parsed.snap === "boolean" ? parsed.snap : DEFAULT_STUDIO_PREFERENCES.snap,
      grid: typeof parsed.grid === "boolean" ? parsed.grid : DEFAULT_STUDIO_PREFERENCES.grid,
    }
  } catch {
    return DEFAULT_STUDIO_PREFERENCES
  }
}

export function writeStudioPreferences(prefs: StudioPreferences) {
  window.localStorage.setItem(STUDIO_PREFS_KEY, JSON.stringify(prefs))
}
