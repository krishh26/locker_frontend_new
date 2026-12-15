"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { PageHeader } from "@/components/dashboard/page-header"
import { toast } from "sonner"
import {
  DEFAULT_STUDIO_PREFERENCES,
  readStudioPreferences,
  writeStudioPreferences,
  type StudioPreferences,
} from "../lib/preferences"

export default function StudioSettingsPage() {
  const [prefs, setPrefs] = useState<StudioPreferences>(DEFAULT_STUDIO_PREFERENCES)

  useEffect(() => {
    setPrefs(readStudioPreferences())
  }, [])

  const save = () => {
    writeStudioPreferences(prefs)
    toast.success("Studio settings saved")
  }

  return (
    <div className="space-y-6 px-4 md:px-6">
      <PageHeader
        title="Studio Settings"
        subtitle="These defaults apply when you open the editor on this device."
        actions={<Button onClick={save}>Save settings</Button>}
      />
      <div className="max-w-lg space-y-5 rounded-lg border bg-card p-4">
        <div className="space-y-2">
          <Label htmlFor="default-zoom">Default zoom (%)</Label>
          <Input
            id="default-zoom"
            type="number"
            min={25}
            max={200}
            step={5}
            value={Math.round(prefs.defaultZoom * 100)}
            onChange={(event) => {
              const percent = Number(event.target.value)
              setPrefs((current) => ({
                ...current,
                defaultZoom: Number.isFinite(percent) ? Math.min(2, Math.max(0.25, percent / 100)) : current.defaultZoom,
              }))
            }}
          />
        </div>
        {(
          [
            ["rulers", "Show rulers"],
            ["showGuides", "Show guides"],
            ["showMargins", "Show page margins"],
            ["snap", "Snap to edges and guides"],
            ["grid", "Show grid"],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="flex items-center justify-between gap-3 text-sm">
            <span>{label}</span>
            <Switch
              checked={prefs[key]}
              onCheckedChange={(checked) => setPrefs((current) => ({ ...current, [key]: checked }))}
            />
          </label>
        ))}
      </div>
    </div>
  )
}
