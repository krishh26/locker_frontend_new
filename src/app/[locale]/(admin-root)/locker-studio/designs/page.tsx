"use client"

import { useMemo, useState } from "react"
import { Copy, Link2, Search } from "lucide-react"
import { useRouter } from "@/i18n/navigation"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { PageHeader } from "@/components/dashboard/page-header"
import {
  useDuplicateStudioDesignMutation,
  useListStudioDesignsQuery,
} from "@/store/api/studio/studioApi"
import { ImportCanvaDialog } from "../components/import-canva-dialog"

function editedLabel(value?: string) {
  if (!value) return "Saved"
  const then = new Date(value).getTime()
  if (!Number.isFinite(then)) return "Saved"
  const minutes = Math.max(0, Math.round((Date.now() - then) / 60000))
  if (minutes < 1) return "Edited just now"
  if (minutes < 60) return `Edited ${minutes} min ago`
  const hours = Math.round(minutes / 60)
  if (hours < 24) return `Edited ${hours} hour${hours === 1 ? "" : "s"} ago`
  const days = Math.round(hours / 24)
  return `Edited ${days} day${days === 1 ? "" : "s"} ago`
}

export default function StudioMyDesignsPage() {
  const router = useRouter()
  const { data, isLoading, isError } = useListStudioDesignsQuery()
  const [duplicateDesign, { isLoading: isDuplicating }] = useDuplicateStudioDesignMutation()
  const [query, setQuery] = useState("")
  const [canvaOpen, setCanvaOpen] = useState(false)

  const designs = useMemo(() => {
    const rows = data?.data ?? []
    const needle = query.trim().toLowerCase()
    if (!needle) return rows
    return rows.filter((design) => design.name.toLowerCase().includes(needle))
  }, [data?.data, query])

  return (
    <div className="space-y-6 px-4 md:px-6">
      <PageHeader
        title="My Designs"
        subtitle="Open and continue your Locker Studio documents. Designs created from templates stay independent of later template edits."
      />
      <ImportCanvaDialog open={canvaOpen} onOpenChange={setCanvaOpen} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search my designs"
            className="pl-9"
          />
        </div>
        <Button type="button" variant="outline" onClick={() => setCanvaOpen(true)}>
          <Link2 className="size-4" />
          Import from Canva
        </Button>
      </div>
      {isLoading ? <p className="text-sm text-muted-foreground">Loading designs…</p> : null}
      {isError ? <p className="text-sm text-destructive">Could not load designs.</p> : null}
      {!isLoading && !isError && designs.length === 0 ? (
        <p className="text-sm text-muted-foreground">No designs yet. Open the editor or use a template.</p>
      ) : null}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {designs.map((design) => (
          <article key={design.id} className="group">
            <button
              type="button"
              onClick={() => router.push(`/locker-studio/${design.id}`)}
              className="flex aspect-[4/3] w-full items-center justify-center rounded-xl border bg-muted/40 shadow-sm transition group-hover:shadow-md"
            >
              <span className="mx-6 line-clamp-3 text-center text-sm font-medium">{design.name}</span>
            </button>
            <div className="mt-2 flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{design.name}</p>
                <p className="text-xs text-muted-foreground">{editedLabel(design.updated_at)}</p>
              </div>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7 shrink-0"
                aria-label="Duplicate"
                disabled={isDuplicating}
                onClick={() => {
                  void duplicateDesign(design.id)
                    .unwrap()
                    .then((copy) => router.push(`/locker-studio/${copy.data.id}`))
                    .catch(() => toast.error("Could not duplicate this design"))
                }}
              >
                <Copy className="size-3.5" />
              </Button>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
