"use client"

import { useMemo, useState } from "react"
import { useRouter } from "@/i18n/navigation"
import {
  Award,
  Copy,
  FileText,
  Home,
  ImageIcon,
  LayoutTemplate,
  Mail,
  Megaphone,
  Link2,
  Newspaper,
  Plus,
  Search,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"
import {
  useCreateStudioDesignMutation,
  useDuplicateStudioDesignMutation,
  useListStudioDesignsQuery,
  useListStudioTemplatesQuery,
  useSaveStudioDesignMutation,
  useUseStudioTemplateMutation,
} from "@/store/api/studio/studioApi"
import { createPage, STUDIO_SCHEMA_VERSION } from "./lib/document"
import { STUDIO_TEMPLATES, type StudioTemplate } from "./lib/templates"
import { ImportCanvaDialog } from "./components/import-canva-dialog"

const CATEGORY_ICONS: Record<string, typeof Newspaper> = {
  Newsletters: Newspaper,
  "School notices": Megaphone,
  "Educational announcements": Mail,
  "Flyers and posters": ImageIcon,
  Certificates: Award,
  Reports: FileText,
  Invitations: Mail,
  "Blank pages": Plus,
}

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

export default function LockerStudioPage() {
  const router = useRouter()
  const [tab, setTab] = useState<"home" | "templates">("home")
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)
  const [canvaOpen, setCanvaOpen] = useState(false)
  const { data, isLoading, isError } = useListStudioDesignsQuery()
  const { data: libraryData } = useListStudioTemplatesQuery({
    q: query.trim() || undefined,
    category: category || undefined,
  })
  const [createDesign, { isLoading: isCreating }] = useCreateStudioDesignMutation()
  const [saveDesign] = useSaveStudioDesignMutation()
  const [duplicateDesign, { isLoading: isDuplicating }] = useDuplicateStudioDesignMutation()
  const [createFromLibraryTemplate, { isLoading: isUsingLibrary }] = useUseStudioTemplateMutation()

  const designs = useMemo(() => data?.data ?? [], [data?.data])
  const libraryTemplates = libraryData?.data ?? []
  const needle = query.trim().toLowerCase()
  const busy = isCreating || isUsingLibrary

  const visibleDesigns = useMemo(() => {
    const matched = needle
      ? designs.filter((design) => design.name.toLowerCase().includes(needle))
      : designs
    return showAll ? matched : matched.slice(0, 8)
  }, [designs, needle, showAll])

  const visibleTemplates = useMemo(() => {
    return STUDIO_TEMPLATES.filter((template) => {
      if (category && template.category !== category) return false
      if (!needle) return true
      return (
        template.name.toLowerCase().includes(needle) ||
        template.category.toLowerCase().includes(needle)
      )
    })
  }, [category, needle])

  const failureMessage = (error: unknown) => {
    if (error && typeof error === "object" && "data" in error) {
      const data = (error as { data?: { message?: string } }).data
      if (typeof data?.message === "string") return data.message
    }
    return "Could not create the document. Try again."
  }

  const openBlank = async () => {
    try {
      const created = await createDesign({ name: "Untitled newsletter" }).unwrap()
      router.push(`/locker-studio/${created.data.id}`)
    } catch (error) {
      toast.error(failureMessage(error))
    }
  }

  const openTemplate = async (template: StudioTemplate) => {
    try {
      const created = await createDesign({ name: template.name }).unwrap()
      const page = createPage(1, {
        name: template.name,
        width: template.width,
        height: template.height,
        background: template.background,
        elements: template.build(),
      })
      await saveDesign({
        id: created.data.id,
        name: template.name,
        revision: created.data.revision,
        document: {
          schemaVersion: STUDIO_SCHEMA_VERSION,
          id: `design-${created.data.id}`,
          name: template.name,
          pages: [page],
        },
      }).unwrap()
      router.push(`/locker-studio/${created.data.id}`)
    } catch (error) {
      toast.error(failureMessage(error))
    }
  }

  const openLibraryTemplate = async (id: number) => {
    try {
      const created = await createFromLibraryTemplate({ id }).unwrap()
      router.push(`/locker-studio/${created.data.id}`)
    } catch (error) {
      toast.error(failureMessage(error))
    }
  }

  return (
    <div className="-my-4 flex min-h-[calc(100dvh-var(--header-height))] flex-col bg-background md:-my-6">
      <div className="bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-violet-100 via-sky-50 to-background px-6 pb-8 pt-10 dark:from-violet-950/40 dark:via-background">
        <h1 className="text-center text-4xl font-semibold tracking-tight text-violet-700 dark:text-violet-300">
          What will you design today?
        </h1>
        <div className="mt-6 flex items-center justify-center gap-2">
          <Button
            type="button"
            variant={tab === "home" ? "secondary" : "ghost"}
            className="rounded-full"
            onClick={() => setTab("home")}
          >
            <Home className="size-4" />
            Home
          </Button>
          <Button
            type="button"
            variant={tab === "templates" ? "secondary" : "ghost"}
            className="rounded-full"
            onClick={() => setTab("templates")}
          >
            <LayoutTemplate className="size-4" />
            Templates
          </Button>
        </div>
        <div className="relative mx-auto mt-5 max-w-3xl">
          <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search anything"
            className="h-12 rounded-full bg-background pl-11 shadow-sm"
          />
        </div>
      </div>

      <div className="flex gap-3 overflow-x-auto px-6 py-5">
        <CategoryButton
          label="Blank page"
          icon={Plus}
          active={category === null && tab === "home"}
          disabled={busy}
          onClick={() => void openBlank()}
        />
        {STUDIO_TEMPLATES.map((template) => {
          const Icon = CATEGORY_ICONS[template.category] ?? LayoutTemplate
          return (
            <CategoryButton
              key={template.id}
              label={template.name}
              icon={Icon}
              color={template.accent}
              active={category === template.category && tab === "templates"}
              disabled={busy}
              onClick={() => {
                setCategory(template.category)
                setTab("templates")
              }}
            />
          )
        })}
      </div>

      <ImportCanvaDialog open={canvaOpen} onOpenChange={setCanvaOpen} />

      <div className="flex-1 px-6 pb-10">
        {tab === "home" ? (
          <>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Continue designing</h2>
              <Button type="button" variant="outline" onClick={() => setCanvaOpen(true)}>
                <Link2 className="size-4" />
                Import from Canva
              </Button>
            </div>
            {isLoading ? <p className="text-sm text-muted-foreground">Loading documents…</p> : null}
            {isError ? <p className="text-sm text-destructive">Could not load documents.</p> : null}
            {!isLoading && !isError && visibleDesigns.length === 0 ? (
              <p className="text-sm text-muted-foreground">No designs yet. Start from a blank page or a template.</p>
            ) : null}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {visibleDesigns.map((design) => (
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
                          .catch((error: unknown) => toast.error(failureMessage(error)))
                      }}
                    >
                      <Copy className="size-3.5" />
                    </Button>
                  </div>
                </article>
              ))}
            </div>
            {!showAll && designs.length > 8 ? (
              <div className="mt-6 flex justify-center">
                <Button type="button" variant="outline" className="rounded-full" onClick={() => setShowAll(true)}>
                  Show more
                </Button>
              </div>
            ) : null}
          </>
        ) : (
          <>
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold">{category ?? "Templates"}</h2>
              {category ? (
                <Button type="button" variant="ghost" size="sm" onClick={() => setCategory(null)}>
                  All templates
                </Button>
              ) : null}
            </div>
            {libraryTemplates.length ? (
              <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {libraryTemplates.map((template) => (
                  <button
                    key={`lib-${template.id}`}
                    type="button"
                    disabled={busy}
                    onClick={() => void openLibraryTemplate(template.id)}
                    className="overflow-hidden rounded-xl border text-left shadow-sm transition hover:shadow-md disabled:opacity-60"
                  >
                    <span
                      className="flex aspect-[4/3] items-end bg-muted/40 bg-cover bg-center p-4"
                      style={{
                        backgroundImage: template.thumbnail_url || template.cover_url
                          ? `url(${template.thumbnail_url || template.cover_url})`
                          : undefined,
                      }}
                    >
                      <span className="rounded-md bg-background/80 px-2 py-1 text-xs font-medium">
                        {template.category}
                      </span>
                    </span>
                    <span className="block px-3 py-2 text-sm font-medium">{template.name}</span>
                  </button>
                ))}
              </div>
            ) : null}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {visibleTemplates.map((template) => (
                <button
                  key={template.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void openTemplate(template)}
                  className="overflow-hidden rounded-xl border text-left shadow-sm transition hover:shadow-md disabled:opacity-60"
                >
                  <span
                    className="flex aspect-[4/3] items-end p-4"
                    style={{ background: `linear-gradient(160deg, ${template.background}, ${template.accent}33)` }}
                  >
                    <span className="rounded-md bg-background/80 px-2 py-1 text-xs font-medium">{template.category}</span>
                  </span>
                  <span className="block px-3 py-2 text-sm font-medium">{template.name}</span>
                </button>
              ))}
            </div>
            {visibleTemplates.length === 0 && libraryTemplates.length === 0 ? (
              <p className="text-sm text-muted-foreground">No templates match that search.</p>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}

function CategoryButton({
  label,
  icon: Icon,
  color,
  active,
  disabled,
  onClick,
}: {
  label: string
  icon: typeof Plus
  color?: string
  active?: boolean
  disabled?: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex w-24 shrink-0 flex-col items-center gap-2 text-center disabled:opacity-60"
    >
      <span
        className={cn(
          "flex size-14 items-center justify-center rounded-2xl border bg-card shadow-sm",
          active && "ring-2 ring-violet-500",
        )}
        style={color ? { color } : undefined}
      >
        <Icon className="size-6" />
      </span>
      <span className="line-clamp-2 text-xs leading-tight text-muted-foreground">{label}</span>
    </button>
  )
}
