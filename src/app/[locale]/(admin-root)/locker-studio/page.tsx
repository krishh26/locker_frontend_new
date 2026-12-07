"use client"

import { useRouter } from "@/i18n/navigation"
import { Button } from "@/components/ui/button"
import { PageHeader } from "@/components/dashboard/page-header"
import {
  useCreateStudioDesignMutation,
  useDuplicateStudioDesignMutation,
  useListStudioDesignsQuery,
} from "@/store/api/studio/studioApi"

export default function LockerStudioPage() {
  const router = useRouter()
  const { data, isLoading, isError } = useListStudioDesignsQuery()
  const [createDesign, { isLoading: isCreating }] = useCreateStudioDesignMutation()
  const [duplicateDesign, { isLoading: isDuplicating }] = useDuplicateStudioDesignMutation()

  const openNew = async () => {
    const created = await createDesign({ name: "Untitled newsletter" }).unwrap()
    router.push(`/locker-studio/${created.data.id}`)
  }

  return (
    <div className="space-y-4 px-4 md:px-6">
      <PageHeader
        title="Locker Studio"
        subtitle="Newsletters saved to your account."
        actions={
          <Button onClick={() => void openNew()} disabled={isCreating}>
            New newsletter
          </Button>
        }
      />
      {isLoading ? <p className="text-sm text-muted-foreground">Loading documents…</p> : null}
      {isError ? (
        <p className="text-sm text-destructive">Could not load documents.</p>
      ) : null}
      {!isError ? (
      <ul className="divide-y rounded-lg border bg-card">
        {(data?.data ?? []).map((design) => (
          <li key={design.id} className="flex items-center justify-between gap-3 px-4 py-3">
            <div>
              <p className="font-medium">{design.name}</p>
              <p className="text-xs text-muted-foreground">
                {design.updated_at ? new Date(design.updated_at).toLocaleString() : "Saved"}
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => router.push(`/locker-studio/${design.id}`)}>
                Open
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={isDuplicating}
                onClick={async () => {
                  const copy = await duplicateDesign(design.id).unwrap()
                  router.push(`/locker-studio/${copy.data.id}`)
                }}
              >
                Duplicate
              </Button>
            </div>
          </li>
        ))}
        {!isLoading && (data?.data ?? []).length === 0 ? (
          <li className="px-4 py-6 text-sm text-muted-foreground">No newsletters yet.</li>
        ) : null}
      </ul>
      ) : null}
    </div>
  )
}
