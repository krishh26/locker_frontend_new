import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type { RootState } from "@/store";

const AI_API_BASE_URL = "http://localhost:3004/api/v1";

const aiBaseQuery = fetchBaseQuery({
  baseUrl: AI_API_BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as RootState).auth?.token;
    if (token) headers.set("Authorization", `Bearer ${token}`);
    return headers;
  },
});

export type AiMessage = { id: number; role: "user" | "assistant"; content: string; created_at: string };
export type AiDocument = { id: number; title: string; status: string; created_at: string };
export type AiConversation = { id: number; title: string; updated_at: string };

export const aiApi = createApi({
  reducerPath: "aiApi",
  baseQuery: aiBaseQuery,
  tagTypes: ["AiConversation"],
  endpoints: (builder) => ({
    getAiConversations: builder.query<{ status: boolean; data: AiConversation[] }, void>({
      query: () => "/ai/conversations",
      providesTags: ["AiConversation"],
    }),
    createAiConversation: builder.mutation<{ status: boolean; data: AiConversation }, void>({
      query: () => ({ url: "/ai/conversations", method: "POST", body: {} }),
      invalidatesTags: ["AiConversation"],
    }),
    getAiConversation: builder.query<
      { status: boolean; data: { messages: AiMessage[]; documents: AiDocument[] } },
      number
    >({
      query: (id) => `/ai/conversations/${id}`,
      providesTags: ["AiConversation"],
    }),
    sendAiMessage: builder.mutation<
      { status: boolean; data: { message: AiMessage; document: AiDocument | null }; message?: string },
      { id: number; content: string; documentId?: number }
    >({
      query: ({ id, ...body }) => ({ url: `/ai/conversations/${id}/messages`, method: "POST", body }),
      invalidatesTags: ["AiConversation"],
    }),
    uploadAiFile: builder.mutation<{ status: boolean }, { id: number; file: File }>({
      query: ({ id, file }) => {
        const body = new FormData();
        body.append("file", file);
        return { url: `/ai/conversations/${id}/files`, method: "POST", body };
      },
      invalidatesTags: ["AiConversation"],
    }),
    downloadAiDocument: builder.mutation<{ status: boolean; data: { url: string } }, number>({
      query: (id) => `/ai/documents/${id}/download`,
    }),
  }),
});

export const {
  useGetAiConversationsQuery,
  useCreateAiConversationMutation,
  useGetAiConversationQuery,
  useSendAiMessageMutation,
  useUploadAiFileMutation,
  useDownloadAiDocumentMutation,
} = aiApi;
