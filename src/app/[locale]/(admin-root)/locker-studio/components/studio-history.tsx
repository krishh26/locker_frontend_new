"use client"

import { useState } from "react"
import { History } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { useListStudioVersionsQuery, useRestoreStudioVersionMutation } from "@/store/api/studio/studioApi"

export function StudioHistory({
  designId,
  revision,
  disabled,
}: {
  designId: number
  revision: number
  disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const { data, isFetching } = useListStudioVersionsQuery(designId, { skip: !open })
  const [restore, { isLoading }] = useRestoreStudioVersionMutation()

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Tooltip delayDuration={400}>
        <TooltipTrigger asChild>
          <DialogTrigger asChild>
            <Button variant="ghost" size="icon" className="size-8" aria-label="Version history" disabled={disabled}>
              <History className="size-[18px]" />
            </Button>
          </DialogTrigger>
        </TooltipTrigger>
        <TooltipContent side="bottom" sideOffset={8}>Version history</TooltipContent>
      </Tooltip>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Version history</DialogTitle>
        </DialogHeader>
        <ul className="editor-scrollbar-hidden max-h-80 space-y-2 overflow-y-auto text-sm">
          {isFetching ? <li className="text-muted-foreground">Loading…</li> : null}
          {(data?.data ?? []).map((version) => (
            <li key={version.id} className="flex items-center justify-between gap-2">
              <span>
                Revision {version.revision}
                <span className="block text-xs text-muted-foreground">
                  {new Date(version.created_at).toLocaleString()}
                </span>
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={isLoading || version.revision === revision}
                onClick={async () => {
                  await restore({ id: designId, versionId: version.id, revision }).unwrap()
                  window.location.reload()
                }}
              >
                Restore
              </Button>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
