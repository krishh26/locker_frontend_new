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

type Envelope<T> = { status: boolean; message?: string; data: T }

export const studioApi = createApi({
  reducerPath: "studioApi",
  baseQuery,
  tagTypes: ["StudioDesign", "StudioVersion"],
  endpoints: (builder) => ({
    listStudioDesigns: builder.query<Envelope<StudioDesignRecord[]>, void>({
      query: () => "/studio-design",
      providesTags: ["StudioDesign"],
    }),
    getStudioDesign: builder.query<Envelope<StudioDesignRecord>, number>({
      query: (id) => `/studio-design/${id}`,
      providesTags: (_result, _error, id) => [{ type: "StudioDesign", id }],
    }),
    createStudioDesign: builder.mutation<Envelope<StudioDesignRecord>, { name?: string } | void>({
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
    uploadStudioImage: builder.mutation<{ status: boolean; data: { url: string; key: string } }, File>({
      query: (file) => {
        const body = new FormData()
        body.append("file", file)
        body.append("folder", "LockerStudio")
        return { url: "/upload/file", method: "POST", body }
      },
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
  useStartStudioExportMutation,
  useLazyGetStudioExportQuery,
  useDownloadStudioExportMutation,
} = studioApi
