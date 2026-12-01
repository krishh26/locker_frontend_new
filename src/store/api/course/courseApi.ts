import { createApi } from "@reduxjs/toolkit/query/react";
import type {
  CourseListResponse,
  CourseFilters,
  CourseResponse,
  CourseFormData,
  CourseCreateResponse,
  CourseUpdateResponse,
  AddCourseFromLibraryRequest,
} from "./types";
import { DEFAULT_ERROR_MESSAGE } from "../auth/api";
import { baseQuery } from "@/store/api/baseQuery";
import { clearCoursesList } from "@/store/slices/cacheSlice";

/**
 * Map FE status filter → BE `status` query (course.active).
 * BE: status=true (active), status=false (soft-deleted/archived), omit = all.
 */
const toCourseListStatusParam = (
  status: CourseFilters["status"] = "active",
): "true" | "false" | undefined => {
  if (status === "archived") return "false";
  if (status === "all") return undefined;
  return "true";
};

export const courseApi = createApi({
  reducerPath: "courseApi",
  baseQuery,
  tagTypes: ["Course"],
  endpoints: (builder) => ({
    getCourses: builder.query<CourseListResponse, CourseFilters>({
      query: (filters = {}) => {
        const {
          page = 1,
          page_size = 10,
          keyword = "",
          core_type = "",
          scope = "organisation",
          status = "active",
        } = filters;
        let url = `/course/list?page=${page}&limit=${page_size}&meta=true&scope=${encodeURIComponent(scope)}`;
        const statusParam = toCourseListStatusParam(status);
        if (statusParam !== undefined) {
          url += `&status=${statusParam}`;
        }
        if (keyword) {
          url += `&keyword=${encodeURIComponent(keyword)}`;
        }
        if (core_type) {
          url += `&core_type=${encodeURIComponent(core_type)}`;
        }
        return url;
      },
      providesTags: ["Course"],
      transformResponse: (response: CourseListResponse) => {
        if (!response?.status) {
          throw new Error(response?.error ?? response?.message ?? DEFAULT_ERROR_MESSAGE);
        }
        return response;
      },
    }),
    getCourse: builder.query<CourseResponse, number>({
      query: (courseId) => `/course/get/${courseId}`,
      providesTags: ["Course"],
      transformResponse: (response: CourseResponse) => {
        if (!response?.status) {
          throw new Error(response?.error ?? response?.message ?? DEFAULT_ERROR_MESSAGE);
        }
        return response;
      },
    }),
    createCourse: builder.mutation<CourseCreateResponse, CourseFormData>({
      query: (data) => ({
        url: "/course/create",
        method: "POST",
        body: data,
      }),
      invalidatesTags: ["Course"],
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          // Clear courses cache after successful creation
          dispatch(clearCoursesList());
        } catch {
          // Do nothing on error, let the error be handled by the mutation
        }
      },
      transformResponse: (response: CourseCreateResponse) => {
        if (!response?.status) {
          throw new Error(response?.error ?? response?.message ?? DEFAULT_ERROR_MESSAGE);
        }
        return response;
      },
    }),
    updateCourse: builder.mutation<
      CourseUpdateResponse,
      { id: number; data: Partial<CourseFormData>; silent?: boolean }
    >({
      query: ({ id, data }) => ({
        url: `/course/update/${id}`,
        method: "PATCH",
        body: data,
      }),
      // Silent autosave: do not invalidate — refetch would reset the live form mid-edit.
      // Manual update still refreshes list + detail caches.
      invalidatesTags: (result, error, arg) =>
        arg.silent
          ? []
          : [{ type: "Course", id: arg.id }, "Course"],
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          // Autosave must not thrash the courses list cache
          if (!arg.silent) {
            dispatch(clearCoursesList());
          }
        } catch {
          // Do nothing on error, let the error be handled by the mutation
        }
      },
      transformResponse: (response: CourseUpdateResponse) => {
        if (!response?.status) {
          throw new Error(response?.error ?? response?.message ?? DEFAULT_ERROR_MESSAGE);
        }
        return response;
      },
    }),
    deleteCourse: builder.mutation<{ message: string; status: boolean }, number>({
      query: (id) => ({
        url: `/course/delete/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["Course"],
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          // Clear courses cache after successful deletion
          dispatch(clearCoursesList());
        } catch {
          // Do nothing on error, let the error be handled by the mutation
        }
      },
      transformResponse: (response: { message: string; status: boolean }) => {
        if (!response?.status) {
          throw new Error(response?.message ?? DEFAULT_ERROR_MESSAGE);
        }
        return response;
      },
    }),
    addCourseFromLibrary: builder.mutation<
      CourseCreateResponse,
      AddCourseFromLibraryRequest
    >({
      query: (body) => ({
        url: "/course/add-from-library",
        method: "POST",
        body,
      }),
      invalidatesTags: ["Course"],
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          await queryFulfilled;
          dispatch(clearCoursesList());
        } catch {
          // handled by caller
        }
      },
      transformResponse: (response: CourseCreateResponse) => {
        if (!response?.status) {
          throw new Error(response?.error ?? response?.message ?? DEFAULT_ERROR_MESSAGE);
        }
        return response;
      },
    }),
    getGatewayCourses: builder.query<CourseListResponse, void>({
      query: () =>
        `/course/list?limit=100&core_type=Gateway&scope=organisation&status=true`,
      providesTags: ["Course"],
      transformResponse: (response: CourseListResponse) => {
        if (!response?.status) {
          throw new Error(response?.error ?? response?.message ?? DEFAULT_ERROR_MESSAGE);
        }
        return response;
      },
    }),
    getStandardCourses: builder.query<CourseListResponse, void>({
      query: () =>
        `/course/list?limit=100&core_type=Standard&scope=organisation&status=true`,
      providesTags: ["Course"],
      transformResponse: (response: CourseListResponse) => {
        if (!response?.status) {
          throw new Error(response?.error ?? response?.message ?? DEFAULT_ERROR_MESSAGE);
        }
        return response;
      },
    }),
  }),
});

export const {
  useGetCoursesQuery,
  useLazyGetCoursesQuery,
  useGetCourseQuery,
  useCreateCourseMutation,
  useUpdateCourseMutation,
  useDeleteCourseMutation,
  useAddCourseFromLibraryMutation,
  useGetGatewayCoursesQuery,
  useGetStandardCoursesQuery,
} = courseApi;

