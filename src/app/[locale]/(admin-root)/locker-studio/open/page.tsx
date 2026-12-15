"use client"

import { useEffect, useState } from "react"
import { useRouter } from "@/i18n/navigation"
import { toast } from "sonner"
import { useCreateStudioDesignMutation } from "@/store/api/studio/studioApi"

export default function OpenStudioEditorPage() {
  const router = useRouter()
  const [createDesign] = useCreateStudioDesignMutation()
  const [message, setMessage] = useState("Opening editor…")

  useEffect(() => {
    let cancelled = false
    void (async () => {
      try {
        const created = await createDesign({ name: "Untitled newsletter" }).unwrap()
        if (cancelled) return
        router.replace(`/locker-studio/${created.data.id}`)
      } catch {
        if (cancelled) return
        setMessage("Could not open the editor.")
        toast.error("Could not create a new design")
        router.replace("/locker-studio")
      }
    })()
    return () => {
      cancelled = true
    }
  }, [createDesign, router])

  return <p className="p-6 text-sm text-muted-foreground">{message}</p>
}
