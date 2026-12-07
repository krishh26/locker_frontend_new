'use client'

import { useState, useMemo, useCallback, useEffect } from 'react'
import { useDebounce } from '@/hooks/use-debounce'
import { useRouter } from '@/i18n/navigation'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { setCourseType } from '@/store/slices/courseBuilderSlice'
import { exportTableToPdf } from '@/utils/pdfExport'
import {
  useLazyGetCoursesQuery,
  useDeleteCourseMutation,
  useUpdateCourseMutation,
  useAddCourseFromLibraryMutation,
} from '@/store/api/course/courseApi'
import {
  type ColumnDef,
  type SortingState,
  type ColumnFiltersState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import {
  Download,
  Search,
  Plus,
  MoreHorizontal,
  Edit,
  Trash2,
  Upload,
  Eye,
  ChevronDown,
  FolderInput,
  ArchiveRestore,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import type { Course, CourseFilters } from '@/store/api/course/types'
import { isForbiddenError } from '@/store/api/baseQuery'
import { CourseUploadDialog } from './course-upload-dialog'
import { toast } from 'sonner'
import { Skeleton } from '@/components/ui/skeleton'
import { DataTablePagination } from '@/components/data-table-pagination'
import { useTranslations } from 'next-intl'
import { isMasterAdmin } from '@/utils/permissions'
import { getErrorMessage } from '@/lib/utils'

const courseTypes = ['all', 'Qualification', 'Standard', 'Gateway'] as const
const statusTypes = ['active', 'archived', 'all'] as const

// Master Admin only: own = courses created for all organisations, other = courses owned by an organisation.
const ownershipTypes = ['all', 'own', 'other'] as const
type OwnershipType = (typeof ownershipTypes)[number]
const ownershipToScope: Record<OwnershipType, CourseFilters['scope']> = {
  all: '',
  own: 'global',
  other: 'organisation',
}

const createCourseTypes = ['Qualification', 'Standard', 'Gateway'] as const

// Awarding bodies only apply to Qualification courses.
const awardingBodyFor = (course: Course): string =>
  course.course_core_type === 'Qualification' ? course.awarding_body || '-' : '-'

export function CourseBuilderDataTable() {
  const router = useRouter()
  const dispatch = useAppDispatch()
  const user = useAppSelector((state) => state.auth.user)
  const userRole = user?.role
  const isEmployer = userRole === 'Employer'
  const isAdmin = userRole === 'Admin'
  const showScopeFilter = !isMasterAdmin(user)
  const t = useTranslations('courseBuilder')
  const tCommon = useTranslations('common')
  const tAdmin = useTranslations('adminCommon')

  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [globalFilter, setGlobalFilter] = useState('')
  const debouncedSearch = useDebounce(globalFilter, 400)
  const [courseTypeFilter, setCourseTypeFilter] = useState<string>('all')
  const [statusFilter, setStatusFilter] =
    useState<NonNullable<CourseFilters['status']>>('active')
  const [scopeFilter, setScopeFilter] =
    useState<CourseFilters['scope']>('organisation')
  const [ownershipFilter, setOwnershipFilter] = useState<OwnershipType>('all')
  const isAdminViewingGlobalCourses =
    isAdmin && showScopeFilter && scopeFilter === 'global'
  const showAwardingBody =
    courseTypeFilter === 'all' || courseTypeFilter === 'Qualification'
  const [filters, setFilters] = useState<CourseFilters>({
    page: 1,
    page_size: 10,
    scope: showScopeFilter ? 'organisation' : ownershipToScope.all,
    status: 'active',
  })
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null)
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false)
  const [createCourseMenuOpen, setCreateCourseMenuOpen] = useState(false)
  const searchTerm = globalFilter.trim()
  const [fetchCourses] = useLazyGetCoursesQuery()
  const [allRows, setAllRows] = useState<Course[]>([])
  const [isLoadingAll, setIsLoadingAll] = useState(true)
  const [deleteCourse] = useDeleteCourseMutation()
  const [updateCourse, { isLoading: isRestoringCourse }] =
    useUpdateCourseMutation()
  const [addCourseFromLibrary, { isLoading: isMovingCourse }] =
    useAddCourseFromLibraryMutation()

  // Server-side search across the full course list (not the current page).
  useEffect(() => {
    const nextKeyword = debouncedSearch.trim() || undefined
    setFilters((prev) => {
      if (prev.keyword === nextKeyword) return prev
      return { ...prev, page: 1, keyword: nextKeyword }
    })
  }, [debouncedSearch])

  const handleSearch = useCallback(() => {
    const nextKeyword = globalFilter.trim() || undefined
    setFilters((prev) => ({
      ...prev,
      page: 1,
      keyword: nextKeyword,
      core_type:
        courseTypeFilter && courseTypeFilter !== 'all'
          ? courseTypeFilter
          : undefined,
      scope: showScopeFilter ? scopeFilter : prev.scope,
      status: statusFilter,
    }))
  }, [globalFilter, courseTypeFilter, scopeFilter, showScopeFilter, statusFilter])

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setIsLoadingAll(true)
      try {
        const base: CourseFilters = {
          page_size: 100,
          core_type: filters.core_type,
          scope: filters.scope,
          status: filters.status,
        }
        const first = await fetchCourses({ ...base, page: 1 }).unwrap()
        let rows = first.data ?? []
        const pages = Math.min(first.meta_data?.pages ?? 1, 50)
        for (let page = 2; page <= pages; page += 1) {
          const next = await fetchCourses({ ...base, page }).unwrap()
          rows = rows.concat(next.data ?? [])
        }
        if (!cancelled) setAllRows(rows)
      } catch {
        if (!cancelled) setAllRows([])
      } finally {
        if (!cancelled) setIsLoadingAll(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [filters.core_type, filters.scope, filters.status, fetchCourses])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  const handleClearSearch = () => {
    setGlobalFilter('')
    setCourseTypeFilter('all')
    setStatusFilter('active')
    setScopeFilter('organisation')
    setOwnershipFilter('all')
    setFilters((prev) => ({
      ...prev,
      page: 1,
      keyword: undefined,
      core_type: undefined,
      scope: showScopeFilter ? 'organisation' : ownershipToScope.all,
      status: 'active',
    }))
  }

  const handleOwnershipChange = (value: string) => {
    const nextOwnership = (ownershipTypes.includes(value as OwnershipType)
      ? value
      : 'all') as OwnershipType
    setOwnershipFilter(nextOwnership)
    setFilters((prev) => ({
      ...prev,
      page: 1,
      scope: ownershipToScope[nextOwnership],
    }))
  }

  const handleCourseTypeChange = (value: string) => {
    setCourseTypeFilter(value)
    setFilters((prev) => ({
      ...prev,
      page: 1,
      core_type: value && value !== 'all' ? value : undefined,
    }))
  }

  const handleStatusChange = (value: string) => {
    const nextStatus = (statusTypes.includes(value as (typeof statusTypes)[number])
      ? value
      : 'active') as NonNullable<CourseFilters['status']>
    setStatusFilter(nextStatus)
    setFilters((prev) => ({
      ...prev,
      page: 1,
      status: nextStatus,
    }))
  }

  const handleScopeChange = (value: string) => {
    const nextScope: CourseFilters['scope'] =
      value === 'global' ? 'global' : 'organisation'
    setScopeFilter(nextScope)
    setFilters((prev) => ({
      ...prev,
      page: 1,
      scope: nextScope,
    }))
  }

  const handleCreateCourse = (courseCoreType: string) => {
    dispatch(setCourseType(courseCoreType))
    router.push('/course-builder/course')
    setCreateCourseMenuOpen(false)
  }

  const handleEdit = useCallback(
    (course: Course) => {
      router.push(`/course-builder/course?id=${course.course_id}`)
    },
    [router],
  )

  const handleView = useCallback(
    (course: Course) => {
      router.push(`/course-builder/course?id=${course.course_id}&view=true`)
    },
    [router],
  )

  const handleMoveToPersonal = useCallback(
    async (course: Course) => {
      const organisationId = user?.assignedOrganisationIds?.[0]
      if (!organisationId) {
        toast.error(t('toast.moveToPersonalNoOrganisation'))
        return
      }

      try {
        await addCourseFromLibrary({
          course_id: course.course_id,
          organisation_id: Number(organisationId),
        }).unwrap()
        toast.success(t('toast.moveToPersonalSuccess'))
      } catch (error: unknown) {
        toast.error(getErrorMessage(error) ?? t('toast.moveToPersonalFailed'))
      }
    },
    [addCourseFromLibrary, t, user?.assignedOrganisationIds],
  )

  const handleRestore = useCallback(
    async (course: Course) => {
      try {
        await updateCourse({
          id: course.course_id,
          data: { active: true },
        }).unwrap()
        toast.success(t('toast.restoreSuccess'))
      } catch (error: unknown) {
        if (isForbiddenError(error)) {
          toast.error(getErrorMessage(error) ?? t('toast.forbiddenRestore'))
          return
        }
        toast.error(getErrorMessage(error) ?? t('toast.restoreFailed'))
      }
    },
    [updateCourse, t],
  )

  const handleDeleteClick = (course: Course) => {
    setCourseToDelete(course)
    setDeleteDialogOpen(true)
  }

  const handleDeleteConfirm = async () => {
    if (!courseToDelete) return
    try {
      await deleteCourse(courseToDelete.course_id).unwrap()
      toast.success(t('toast.deleteSuccess'))
      setDeleteDialogOpen(false)
      setCourseToDelete(null)
    } catch (error: unknown) {
      const err = error as {
        status?: number
        data?: { message?: string; error?: string }
      }
      if (isForbiddenError(err)) {
        toast.error(err?.data?.message ?? t('toast.forbiddenDelete'))
        return
      }
      const errorMessage = err?.data?.message ?? err?.data?.error
      toast.error(errorMessage || t('toast.deleteFailed'))
    }
  }

  const handlePageChange = (page: number) => {
    setFilters((prev) => ({ ...prev, page }))
  }

  const handleExportCsv = () => {
    if (!allRows.length) {
      toast.info(tAdmin('noDataToExport'))
      return
    }

    const headers = [
      t('table.headers.courseName'),
      t('table.headers.code'),
      t('table.headers.coreType'),
      t('table.headers.level'),
      t('table.headers.sector'),
      t('table.headers.learningHours'),
      ...(showAwardingBody ? [t('table.headers.awardingBody')] : []),
    ]
    const rows = visibleCourses.map((course) => [
      course.course_name,
      course.course_code,
      course.course_core_type,
      course.level,
      course.sector,
      course.guided_learning_hours,
      ...(showAwardingBody ? [awardingBodyFor(course)] : []),
    ])

    const csvContent = [
      headers.join(','),
      ...rows.map((row) => row.map((cell) => `"${cell}"`).join(',')),
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `courses_export_${new Date().toISOString().split('T')[0]}.csv`
    link.click()
    URL.revokeObjectURL(url)
    toast.success(tAdmin('csvExported'))
  }

  const handleExportPdf = () => {
    if (!allRows.length) {
      toast.info(tAdmin('noDataToExport'))
      return
    }
    const headers = [
      t('table.headers.courseName'),
      t('table.headers.code'),
      t('table.headers.coreType'),
      t('table.headers.level'),
      t('table.headers.sector'),
      t('table.headers.learningHours'),
      ...(showAwardingBody ? [t('table.headers.awardingBody')] : []),
    ]
    const rows = visibleCourses.map((course) => [
      course.course_name,
      course.course_code,
      course.course_core_type,
      course.level,
      course.sector,
      String(course.guided_learning_hours ?? ''),
      ...(showAwardingBody ? [awardingBodyFor(course)] : []),
    ])
    void exportTableToPdf({ title: t('export.pdfTitle'), headers, rows })
    toast.success(t('export.pdfExported'))
  }

  const columns: ColumnDef<Course>[] = useMemo(
    () => [
      {
        accessorKey: 'course_name',
        header: t('table.headers.courseName'),
        cell: ({ row }) => {
          const name = row.original.course_name
          const isArchived = row.original.active === false
          return (
            <div className='flex w-full items-start gap-2'>
              <span
                className='block w-full max-w-[60ch] break-words whitespace-normal leading-snug'
                title={name}
              >
                {name}
              </span>
              {isArchived && (
                <Badge variant='secondary' className='shrink-0'>
                  {t('table.archivedBadge')}
                </Badge>
              )}
            </div>
          )
        },
      },
      {
        accessorKey: 'course_code',
        header: t('table.headers.code'),
      },
      {
        accessorKey: 'course_core_type',
        header: t('table.headers.coreType'),
      },
      {
        accessorKey: 'level',
        header: t('table.headers.level'),
      },
      ...(showAwardingBody
        ? [
            {
              id: 'awarding_body',
              header: t('table.headers.awardingBody'),
              cell: ({ row }) => awardingBodyFor(row.original),
            } satisfies ColumnDef<Course>,
          ]
        : []),
      {
        id: 'actions',
        header: tAdmin('actions'),
        cell: ({ row }) => {
          const course = row.original
          const showGlobalAdminActions = isAdminViewingGlobalCourses
          const isArchived = course.active === false

          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant='ghost' className='h-8 w-8 p-0'>
                  <span className='sr-only'>Open menu</span>
                  <MoreHorizontal className='h-4 w-4' />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align='end'>
                {showGlobalAdminActions ? (
                  <>
                    <DropdownMenuItem onClick={() => handleView(course)}>
                      <Eye className='mr-2 h-4 w-4' />
                      {t('table.actions.view')}
                    </DropdownMenuItem>
                    {!isArchived && (
                      <DropdownMenuItem
                        onClick={() => handleMoveToPersonal(course)}
                        disabled={isMovingCourse}
                      >
                        <FolderInput className='mr-2 h-4 w-4' />
                        {t('table.actions.moveToPersonal')}
                      </DropdownMenuItem>
                    )}
                  </>
                ) : (
                  !isEmployer && (
                    <>
                      <DropdownMenuItem onClick={() => handleEdit(course)}>
                        <Edit className='mr-2 h-4 w-4' />
                        {tCommon('edit')}
                      </DropdownMenuItem>
                      {isArchived ? (
                        <DropdownMenuItem
                          onClick={() => handleRestore(course)}
                          disabled={isRestoringCourse}
                        >
                          <ArchiveRestore className='mr-2 h-4 w-4' />
                          {t('table.actions.restore')}
                        </DropdownMenuItem>
                      ) : (
                        <DropdownMenuItem
                          onClick={() => handleDeleteClick(course)}
                          className='text-destructive'
                        >
                          <Trash2 className='mr-2 h-4 w-4' />
                          {tCommon('delete')}
                        </DropdownMenuItem>
                      )}
                    </>
                  )
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          )
        },
      },
    ],
    [
      handleEdit,
      handleView,
      handleMoveToPersonal,
      handleRestore,
      isAdminViewingGlobalCourses,
      isEmployer,
      isMovingCourse,
      isRestoringCourse,
      showAwardingBody,
      t,
      tCommon,
      tAdmin,
    ],
  )

  const visibleCourses = useMemo(() => {
    const query = searchTerm.toLowerCase()
    const matched = !query
      ? allRows
      : allRows.filter((course) =>
          [
            course.course_name,
            course.course_code,
            course.course_core_type,
            course.level,
            course.sector,
          ].some((value) => String(value ?? "").toLowerCase().includes(query))
        )
    return [...matched].sort((a, b) =>
      (a.course_name || "").localeCompare(b.course_name || "", undefined, {
        sensitivity: "base",
      })
    )
  }, [allRows, searchTerm])

  const pageSize = filters.page_size ?? 10
  const currentPage = filters.page ?? 1
  const pagedCourses = useMemo(() => {
    const start = (currentPage - 1) * pageSize
    return visibleCourses.slice(start, start + pageSize)
  }, [visibleCourses, currentPage, pageSize])

  const table = useReactTable({
    data: pagedCourses,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
    },
    manualPagination: true,
    manualFiltering: true,
    pageCount: Math.max(1, Math.ceil(visibleCourses.length / pageSize)),
  })

  if (isLoadingAll) {
    return (
      <div className='w-full space-y-4'>
        <div className='flex items-center justify-center py-12'>
          <div className='space-y-2 w-full'>
            <Skeleton className='h-10 w-full' />
            <Skeleton className='h-10 w-full' />
            <Skeleton className='h-10 w-full' />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className='w-full space-y-4'>
      {/* Search and Actions Bar */}
      <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
        <div className='flex flex-1 flex-col gap-2 sm:flex-row sm:items-center'>
          <div className='relative w-full sm:w-96 shrink-0'>
            <Search className='absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
            <Input
              placeholder={t('filters.searchPlaceholder')}
              value={globalFilter ?? ''}
              onChange={(e) => setGlobalFilter(e.target.value)}
              onKeyDown={handleKeyDown}
              className='h-10 pl-9'
            />
          </div>
          <Select
            value={courseTypeFilter}
            onValueChange={handleCourseTypeChange}
          >
            <SelectTrigger className='w-full sm:w-50'>
              <SelectValue placeholder={t('filters.courseTypePlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              {courseTypes.map((type) => (
                <SelectItem key={type} value={type}>
                  {t(`filters.courseTypes.${type}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={handleStatusChange}>
            <SelectTrigger className='w-full sm:w-40'>
              <SelectValue placeholder={t('filters.statusPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              {statusTypes.map((status) => (
                <SelectItem key={status} value={status}>
                  {t(`filters.statusTypes.${status}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {showScopeFilter && (
            <Select value={scopeFilter} onValueChange={handleScopeChange}>
              <SelectTrigger className='w-full sm:w-50'>
                <SelectValue placeholder={t('filters.scopePlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='organisation'>
                  {t('filters.scopeTypes.organisation')}
                </SelectItem>
                <SelectItem value='global'>
                  {t('filters.scopeTypes.global')}
                </SelectItem>
              </SelectContent>
            </Select>
          )}
          {!showScopeFilter && (
            <Select value={ownershipFilter} onValueChange={handleOwnershipChange}>
              <SelectTrigger className='w-full sm:w-50'>
                <SelectValue placeholder={t('filters.ownershipPlaceholder')} />
              </SelectTrigger>
              <SelectContent>
                {ownershipTypes.map((type) => (
                  <SelectItem key={type} value={type}>
                    {t(`filters.ownershipTypes.${type}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          {(globalFilter ||
            (courseTypeFilter && courseTypeFilter !== 'all') ||
            statusFilter !== 'active' ||
            (showScopeFilter && scopeFilter !== 'organisation') ||
            (!showScopeFilter && ownershipFilter !== 'all')) && (
            <Button
              variant='ghost'
              size='sm'
              onClick={handleClearSearch}
              className='sm:w-auto'
            >
              {tAdmin('clear')}
            </Button>
          )}
        </div>
        <div className='flex items-center flex-wrap justify-end gap-2'>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant='outline' className='cursor-pointer'>
                <Download className='mr-2 size-4' />
                {tAdmin('export')}
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end'>
              <DropdownMenuItem
                onClick={handleExportCsv}
                className='cursor-pointer'
              >
                {tAdmin('exportCsv')}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleExportPdf}
                className='cursor-pointer'
              >
                {tAdmin('exportPdf')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {!isEmployer && (
            <>
              <Button
                variant='outline'
                onClick={() => setIsUploadDialogOpen(true)}
                className='cursor-pointer'
              >
                <Upload className='mr-2 size-4' />
                {t('upload.button')}
              </Button>
              <DropdownMenu
                open={createCourseMenuOpen}
                onOpenChange={setCreateCourseMenuOpen}
              >
                <DropdownMenuTrigger asChild>
                  <Button className='cursor-pointer'>
                    <Plus className='mr-2 size-4' />
                    {t('create.button')}
                    <ChevronDown className='ml-2 size-4' />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='end'>
                  {createCourseTypes.map((type) => (
                    <DropdownMenuItem
                      key={type}
                      onClick={() => handleCreateCourse(type)}
                      className='cursor-pointer'
                    >
                      <div className='flex flex-col'>
                        <span className='font-medium'>
                          {t(`create.types.${type}.label`)}
                        </span>
                        <span className='text-xs text-muted-foreground'>
                          {t(`create.types.${type}.description`)}
                        </span>
                      </div>
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          )}
        </div>
      </div>

      {/* Table */}
      <div className='w-full rounded-md border overflow-x-auto'>
        <Table className='w-full'>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const isCourseName = header.column.id === 'course_name'
                  return (
                    <TableHead
                      key={header.id}
                      className={
                        isCourseName
                          ? 'h-8 px-2 py-1 whitespace-normal'
                          : 'h-8 px-2 py-1'
                      }
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                >
                  {row.getVisibleCells().map((cell) => {
                    const isCourseName = cell.column.id === 'course_name'
                    return (
                      <TableCell
                        key={cell.id}
                        className={
                          isCourseName
                            ? 'px-2 py-1 align-top whitespace-normal'
                            : 'px-2 py-1'
                        }
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext(),
                        )}
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className='h-24 text-center'
                >
                  {tAdmin('noResults')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {visibleCourses.length > pageSize && (
        <DataTablePagination
          table={table}
          manualPagination={true}
          currentPage={currentPage}
          totalPages={Math.max(1, Math.ceil(visibleCourses.length / pageSize))}
          totalItems={visibleCourses.length}
          pageSize={pageSize}
          onPageChange={handlePageChange}
          onPageSizeChange={(newPageSize) => {
            setFilters((prev) => ({
              ...prev,
              page: 1,
              page_size: newPageSize,
            }))
          }}
        />
      )}

      {/* Upload Dialog */}
      <CourseUploadDialog
        open={isUploadDialogOpen}
        onOpenChange={setIsUploadDialogOpen}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('deleteDialog.title')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('deleteDialog.description', {
                name: courseToDelete?.course_name ?? '',
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className='bg-destructive text-destructive-foreground hover:bg-destructive/90'
            >
              {tCommon('delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
