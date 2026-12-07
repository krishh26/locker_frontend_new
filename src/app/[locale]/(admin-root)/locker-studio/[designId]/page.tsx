"use client"

import dynamic from "next/dynamic"
import { use } from "react"
import { useGetStudioDesignQuery } from "@/store/api/studio/studioApi"
import type { StudioDocument } from "../lib/document"

const StudioEditor = dynamic(
  () => import("../components/studio-editor").then((mod) => mod.StudioEditor),
  {
    ssr: false,
    loading: () => (
      <p className="p-6 text-sm text-muted-foreground">Loading editor…</p>
    ),
  },
)

export default function StudioDesignPage({ params }: { params: Promise<{ designId: string }> }) {
  const { designId } = use(params)
  const id = Number(designId)
  const { data, isLoading, isError } = useGetStudioDesignQuery(id, { skip: !Number.isFinite(id) })

  if (!Number.isFinite(id)) {
    return <p className="p-6 text-sm text-destructive">This document link is not valid.</p>
  }
  if (isLoading) {
    return <p className="p-6 text-sm text-muted-foreground">Loading newsletter…</p>
  }
  if (isError || !data?.data?.document) {
    return <p className="p-6 text-sm text-destructive">This newsletter could not be opened.</p>
  }

  const record = data.data
  return (
    <StudioEditor
      key={record.id}
      designId={record.id}
      initialRevision={record.revision}
      initialDocument={record.document as StudioDocument}
    />
  )
}
