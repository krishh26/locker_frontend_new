import { createApi } from "@reduxjs/toolkit/query/react"
import { baseQuery } from "@/store/api/baseQuery"
import type { StudioDocument } from "@/app/[locale]/(admin-root)/locker-studio/lib/document"

export type StudioDesignRecord = {
  id: number
  name: string
  revision: number
  schema_version?: number
  document?: StudioDocument
  updated_at?: string
  created_at?: string
}

export type StudioVersionRecord = {
  id: number
  revision: number
  name: string
  created_at: string
}

export type StudioTemplateStatus = "draft" | "published" | "archived"

export type StudioTemplateRecord = {
  id: number
  name: string
  description: string | null
  category: string
  tags: string[]
  thumbnail_url: string | null
  cover_url: string | null
  width: number
  height: number
  schema_version: number
  status: StudioTemplateStatus
  revision: number
  creator_id: number | null
  created_at: string
  updated_at: string
  document?: StudioDocument
}

type Envelope<T> = { status: boolean; message?: string; data: T }

export type StudioAssetRecord = {
  id: number
  filename: string
  url: string
  key: string
  mime_type: string
  file_size: number
  created_at: string
}

export type StudioAssetListParams = {
  q?: string
  page?: number
  limit?: number
  recent?: boolean
}

export type StudioAssetList = {
  items: StudioAssetRecord[]
  page: number
  limit: number
  total: number
}

export type StudioTemplateListParams = {
  q?: string
  category?: string
  status?: StudioTemplateStatus | ""
  manage?: boolean
}

export type CreateStudioTemplateBody = {
  name: string
  description?: string
  category?: string
  tags?: string[]
  document: StudioDocument
  width?: number
  height?: number
  status?: StudioTemplateStatus
  thumbnail_url?: string | null
  cover_url?: string | null
  thumbnail_data_url?: string
  cover_data_url?: string
}

export type UpdateStudioTemplateBody = {
  id: number
  revision: number
  name?: string
  description?: string
  category?: string
  tags?: string[]
  status?: StudioTemplateStatus
  width?: number
  height?: number
  document?: StudioDocument
  thumbnail_url?: string | null
  cover_url?: string | null
  thumbnail_data_url?: string
  cover_data_url?: string
}

export type StudioFontRecord = {
  family: string
  category: "sans-serif" | "serif" | "display" | "handwriting" | "monospace" | "indic"
  source: "google"
  weights: number[]
  italic: boolean
  subsets: string[]
}

export type StudioFontCatalogue = {
  configured: boolean
  items: StudioFontRecord[]
  cached: boolean
  message?: string
}

export type CanvaImportCapability = {
  credentialsConfigured: boolean
  oauthConnected: boolean
  publicUrlGrantsAccess: boolean
  directEditableImport: boolean
  officialApis: string[]
  reason: string
  nextStep: "export-pptx"
  supportedUpload: "pptx"
}

export type CanvaImportInspect = {
  url: string
  kind: "design" | "shortlink"
  designId: string | null
  shortlinkId: string | null
  directAccess: boolean
  publicUrlGrantsAccess: boolean
  capability: CanvaImportCapability
  nextStep: "export-pptx"
  message: string
}

export const studioApi = createApi({
  reducerPath: "studioApi",
  baseQuery,
  tagTypes: ["StudioDesign", "StudioVersion", "StudioTemplate", "StudioAsset"],
  endpoints: (builder) => ({
    listStudioDesigns: builder.query<Envelope<StudioDesignRecord[]>, void>({
      query: () => "/studio-design",
      providesTags: ["StudioDesign"],
    }),
    getStudioDesign: builder.query<Envelope<StudioDesignRecord>, number>({
      query: (id) => `/studio-design/${id}`,
      providesTags: (_result, _error, id) => [{ type: "StudioDesign", id }],
    }),
    createStudioDesign: builder.mutation<
      Envelope<StudioDesignRecord>,
      { name?: string; document?: StudioDocument } | void
    >({
      query: (body) => ({ url: "/studio-design", method: "POST", body: body ?? {} }),
      invalidatesTags: ["StudioDesign"],
    }),
    saveStudioDesign: builder.mutation<
      Envelope<StudioDesignRecord>,
      { id: number; name: string; revision: number; document: StudioDocument }
    >({
      query: ({ id, ...body }) => ({ url: `/studio-design/${id}`, method: "PATCH", body }),
    }),
    duplicateStudioDesign: builder.mutation<Envelope<StudioDesignRecord>, number>({
      query: (id) => ({ url: `/studio-design/${id}/duplicate`, method: "POST" }),
      invalidatesTags: ["StudioDesign"],
    }),
    listStudioVersions: builder.query<Envelope<StudioVersionRecord[]>, number>({
      query: (id) => `/studio-design/${id}/versions`,
      providesTags: (_result, _error, id) => [{ type: "StudioVersion", id }],
    }),
    restoreStudioVersion: builder.mutation<
      Envelope<StudioDesignRecord>,
      { id: number; versionId: number; revision: number }
    >({
      query: ({ id, ...body }) => ({ url: `/studio-design/${id}/restore`, method: "POST", body }),
      invalidatesTags: (_result, _error, arg) => [
        { type: "StudioDesign", id: arg.id },
        { type: "StudioVersion", id: arg.id },
      ],
    }),
    startStudioExport: builder.mutation<{ status: boolean; data: { id: number; status: string; page_count: number } }, number>({
      query: (id) => ({ url: `/studio-design/${id}/exports`, method: "POST" }),
    }),
    getStudioExport: builder.query<{ status: boolean; data: { id: number; status: string; page_count: number; error: string | null } }, { designId: number; exportId: number }>({
      query: ({ designId, exportId }) => `/studio-design/${designId}/exports/${exportId}`,
    }),
    downloadStudioExport: builder.mutation<{ status: boolean; data: { url: string } }, { designId: number; exportId: number }>({
      query: ({ designId, exportId }) => `/studio-design/${designId}/exports/${exportId}/download`,
    }),
    uploadStudioImage: builder.mutation<{ status: boolean; data: StudioAssetRecord }, File>({
      query: (file) => {
        const body = new FormData()
        body.append("file", file)
        return { url: "/studio-asset", method: "POST", body }
      },
      invalidatesTags: ["StudioAsset"],
    }),
    listStudioAssets: builder.query<Envelope<StudioAssetList>, StudioAssetListParams | void>({
      query: (params) => {
        const search = new URLSearchParams()
        if (params?.q) search.set("q", params.q)
        if (params?.page) search.set("page", String(params.page))
        if (params?.limit) search.set("limit", String(params.limit))
        if (params?.recent) search.set("recent", "1")
        const qs = search.toString()
        return `/studio-asset${qs ? `?${qs}` : ""}`
      },
      providesTags: ["StudioAsset"],
    }),
    deleteStudioAsset: builder.mutation<Envelope<{ id: number }>, number>({
      query: (id) => ({ url: `/studio-asset/${id}`, method: "DELETE" }),
      invalidatesTags: ["StudioAsset"],
    }),
    listStudioTemplates: builder.query<Envelope<StudioTemplateRecord[]>, StudioTemplateListParams | void>({
      query: (params) => {
        const search = new URLSearchParams()
        if (params?.q) search.set("q", params.q)
        if (params?.category) search.set("category", params.category)
        if (params?.status) search.set("status", params.status)
        if (params?.manage) search.set("manage", "1")
        const qs = search.toString()
        return `/studio-template${qs ? `?${qs}` : ""}`
      },
      providesTags: ["StudioTemplate"],
    }),
    listStudioTemplateCategories: builder.query<Envelope<string[]>, { manage?: boolean } | void>({
      query: (params) => `/studio-template/categories${params?.manage ? "?manage=1" : ""}`,
      providesTags: ["StudioTemplate"],
    }),
    getStudioTemplate: builder.query<Envelope<StudioTemplateRecord>, { id: number; manage?: boolean }>({
      query: ({ id, manage }) => `/studio-template/${id}${manage ? "?manage=1" : ""}`,
      providesTags: (_result, _error, arg) => [{ type: "StudioTemplate", id: arg.id }],
    }),
    createStudioTemplate: builder.mutation<Envelope<StudioTemplateRecord>, CreateStudioTemplateBody>({
      query: (body) => ({ url: "/studio-template", method: "POST", body }),
      invalidatesTags: ["StudioTemplate"],
    }),
    updateStudioTemplate: builder.mutation<Envelope<StudioTemplateRecord>, UpdateStudioTemplateBody>({
      query: ({ id, ...body }) => ({ url: `/studio-template/${id}`, method: "PATCH", body }),
      invalidatesTags: ["StudioTemplate"],
    }),
    duplicateStudioTemplate: builder.mutation<Envelope<StudioTemplateRecord>, number>({
      query: (id) => ({ url: `/studio-template/${id}/duplicate`, method: "POST" }),
      invalidatesTags: ["StudioTemplate"],
    }),
    deleteStudioTemplate: builder.mutation<Envelope<{ id: number }>, number>({
      query: (id) => ({ url: `/studio-template/${id}`, method: "DELETE" }),
      invalidatesTags: ["StudioTemplate"],
    }),
    useStudioTemplate: builder.mutation<Envelope<StudioDesignRecord & { template_id?: number }>, { id: number; name?: string }>({
      query: ({ id, name }) => ({ url: `/studio-template/${id}/use`, method: "POST", body: name ? { name } : {} }),
      invalidatesTags: ["StudioDesign"],
    }),
    getCanvaImportCapability: builder.query<Envelope<CanvaImportCapability>, void>({
      query: () => "/studio-design/canva-import/capability",
    }),
    inspectCanvaImportUrl: builder.mutation<Envelope<CanvaImportInspect>, { url: string }>({
      query: (body) => ({ url: "/studio-design/canva-import/inspect", method: "POST", body }),
    }),
    listStudioFonts: builder.query<Envelope<StudioFontCatalogue>, { q?: string; category?: string; subset?: string } | void>({
      query: (params) => ({ url: "/studio-design/fonts", params: params ?? {} }),
    }),
  }),
})

export const {
  useListStudioDesignsQuery,
  useGetStudioDesignQuery,
  useCreateStudioDesignMutation,
  useSaveStudioDesignMutation,
  useDuplicateStudioDesignMutation,
  useListStudioVersionsQuery,
  useRestoreStudioVersionMutation,
  useUploadStudioImageMutation,
  useListStudioAssetsQuery,
  useDeleteStudioAssetMutation,
  useStartStudioExportMutation,
  useLazyGetStudioExportQuery,
  useDownloadStudioExportMutation,
  useListStudioTemplatesQuery,
  useListStudioTemplateCategoriesQuery,
  useGetStudioTemplateQuery,
  useCreateStudioTemplateMutation,
  useUpdateStudioTemplateMutation,
  useDuplicateStudioTemplateMutation,
  useDeleteStudioTemplateMutation,
  useUseStudioTemplateMutation,
  useGetCanvaImportCapabilityQuery,
  useInspectCanvaImportUrlMutation,
  useListStudioFontsQuery,
} = studioApi
