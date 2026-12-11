'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useTranslations } from 'next-intl'
import {
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
  type Row,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
import {
  ChevronDown,
  EllipsisVertical,
  Eye,
  Pencil,
  Trash2,
  Download,
  Search,
  Plus,
} from 'lucide-react'
import { useDebounce } from '@/hooks/use-debounce'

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
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Switch } from '@/components/ui/switch'
import { ResourceFormDialog } from './resource-form-dialog'
import { DataTablePagination } from '@/components/data-table-pagination'
import {
  useGetResourcesByCourseQuery,
  useDeleteResourceMutation,
  useExportResourcesPdfMutation,
  useExportResourcesCsvMutation,
} from '@/store/api/resources/resourcesApi'
import { useCachedCoursesList } from '@/store/hooks/useCachedCoursesList'
import { getCourseLabel } from '@/utils/course-label'
import { toast } from 'sonner'
import { useSearchParams } from 'next/navigation'
import { useAppSelector } from '@/store/hooks'
import { selectCurrentCourseId } from '@/store/slices/courseSlice'
import type { Resource } from '@/store/api/resources/types'
import { Loader2 } from 'lucide-react'

function getResourceOpenUrl(resource: Resource): string | undefined {
  const nestedUrl = resource.url?.url
  if (typeof nestedUrl === 'string' && nestedUrl.trim()) {
    return nestedUrl.trim()
  }
  if (typeof resource.file_url === 'string' && resource.file_url.trim()) {
    return resource.file_url.trim()
  }
  if (typeof resource.file === 'string' && /^https?:\/\//i.test(resource.file)) {
    return resource.file
  }
  return undefined
}

export function ResourcesDataTable() {
  const t = useTranslations('resources')
  const tCommon = useTranslations('common')
  const user = useAppSelector((state) => state.auth.user)
  const currentCourseId = useAppSelector(selectCurrentCourseId)
  const searchParams = useSearchParams()
  const isLearner = user?.role === 'Learner'
  const isEmployer = user?.role === 'Employer'
  const courseIdFromUrl = searchParams.get('course_id')
  const [selectedCourseId, setSelectedCourseId] = useState('')
  const [searchKeyword, setSearchKeyword] = useState('')
  const [jobType, setJobType] = useState<'On' | 'Off' | ''>('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const debouncedSearch = useDebounce(searchKeyword, 500)

  const { data: coursesResponse, isLoading: isLoadingCourses } =
    useCachedCoursesList()
  const courses = useMemo(
    () => coursesResponse?.data ?? [],
    [coursesResponse?.data],
  )

  useEffect(() => {
    if (courseIdFromUrl) {
      setSelectedCourseId(String(courseIdFromUrl))
      return
    }
    if (currentCourseId != null) {
      setSelectedCourseId(String(currentCourseId))
      return
    }
    if (selectedCourseId || courses.length === 0) return
    setSelectedCourseId(String(courses[0].course_id))
  }, [courses, selectedCourseId, courseIdFromUrl, currentCourseId])

  const {
    data: resourcesResponse,
    isLoading,
    refetch,
  } = useGetResourcesByCourseQuery(
    {
      course_id: selectedCourseId,
      // Backend expects user_id to resolve signed file URLs (same as course-resources)
      ...(user?.id != null && user.id !== '' ? { user_id: user.id } : {}),
      search: debouncedSearch,
      job_type: jobType,
    },
    { skip: !selectedCourseId },
  )

  const [deleteResource] = useDeleteResourceMutation()

  const [sorting, setSorting] = useState<SortingState>([])
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = useState({})
  const [editResource, setEditResource] = useState<Resource | null>(null)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [deleteResourceId, setDeleteResourceId] = useState<string | null>(null)

  const resources = (resourcesResponse?.data ?? []) as Resource[]

  const getJobTypeLabel = useCallback(
    (value: string | undefined) => {
      switch (value) {
        case 'On':
          return t('options.jobType.on')
        case 'Off':
          return t('options.jobType.off')
        default:
          return value ?? t('common.dash')
      }
    },
    [t]
  )

  const getResourceTypeLabel = useCallback(
    (value: string | undefined) => {
      switch (value?.toUpperCase()) {
        case 'PDF':
          return t('options.resourceType.pdf')
        case 'WORD':
          return t('options.resourceType.word')
        case 'PPT':
          return t('options.resourceType.ppt')
        case 'TEXT':
          return t('options.resourceType.text')
        case 'IMAGE':
          return t('options.resourceType.image')
        case 'VIDEO':
          return t('options.resourceType.video')
        default:
          return value ?? t('common.dash')
      }
    },
    [t]
  )

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteResourceId) return

    try {
      await deleteResource(deleteResourceId).unwrap()
      toast.success(t('table.toast.deleted'))
      setDeleteResourceId(null)
      refetch()
    } catch (error: unknown) {
      const errorMessage =
        error && typeof error === 'object' && 'data' in error
          ? (error as { data?: { error?: string } }).data?.error
          : undefined
      toast.error(errorMessage || t('table.toast.deleteFailed'))
    }
  }, [deleteResource, deleteResourceId, refetch, t])

  const getJobTypeColor = (jobType: string | undefined) => {
    switch (jobType) {
      case 'On':
        return 'text-white bg-primary'
      case 'Off':
        return 'text-white bg-secondary'
      default:
        return 'text-muted-foreground bg-muted'
    }
  }

  const getResourceTypeColor = (resourceType: string | undefined) => {
    switch (resourceType?.toUpperCase()) {
      case 'PDF':
        return 'text-white bg-destructive'
      case 'WORD':
        return 'text-white bg-primary'
      case 'PPT':
        return 'text-white bg-secondary'
      case 'IMAGE':
        return 'text-white bg-accent'
      case 'VIDEO':
        return 'text-white bg-primary'
      default:
        return 'text-muted-foreground bg-muted'
    }
  }

  const exactFilter = (row: Row<Resource>, columnId: string, value: string) => {
    return row.getValue(columnId) === value
  }

  const columns: ColumnDef<Resource>[] = useMemo(
    () => [
      {
        accessorKey: 'name',
        header: t('table.columns.name'),
        cell: ({ row }) => {
          const resource = row.original
          const resourceUrl = getResourceOpenUrl(resource)
          return (
            <div className='flex flex-col'>
              {resourceUrl ? (
                <a
                  href={resourceUrl}
                  target='_blank'
                  rel='noopener noreferrer'
                  className='font-medium text-primary hover:underline'
                >
                  {resource.name}
                </a>
              ) : (
                <span className='font-medium'>{resource.name}</span>
              )}
              {resource.description && (
                <span className='text-sm text-muted-foreground truncate max-w-md'>
                  {resource.description}
                </span>
              )}
            </div>
          )
        },
      },
      {
        accessorKey: 'description',
        header: t('table.columns.description'),
        cell: ({ row }) => {
          const description = row.getValue('description') as string
          return (
            <span className='text-sm max-w-md truncate block'>
              {description || t('common.dash')}
            </span>
          )
        },
      },
      {
        id: 'glh',
        header: t('table.columns.glh'),
        cell: ({ row }) => {
          const resource = row.original
          const hours = resource.hours
          const minutes = resource.minute

          if (hours === null || hours === undefined || hours === '') {
            return <span className='font-medium'>{t('common.dash')}</span>
          }

          const hoursStr = String(hours || 0)
          const minutesStr = String(minutes || 0)
          const glhValue = t('common.glhFormat', {
            hours: hoursStr,
            minutes: minutesStr,
          })

          return <span className='font-medium'>{glhValue}</span>
        },
      },
      {
        accessorKey: 'job_type',
        header: t('table.columns.jobType'),
        cell: ({ row }) => {
          const jobType = row.getValue('job_type') as string
          if (!jobType) return <span>{t('common.dash')}</span>
          return (
            <Badge variant='secondary' className={getJobTypeColor(jobType)}>
              {getJobTypeLabel(jobType)}
            </Badge>
          )
        },
        filterFn: exactFilter,
      },
      {
        accessorKey: 'resource_type',
        header: t('table.columns.resourceType'),
        cell: ({ row }) => {
          const resourceType = row.getValue('resource_type') as string
          if (!resourceType) return <span>{t('common.dash')}</span>
          return (
            <Badge
              variant='secondary'
              className={getResourceTypeColor(resourceType)}
            >
              {getResourceTypeLabel(resourceType)}
            </Badge>
          )
        },
        filterFn: exactFilter,
      },
      {
        id: 'actions',
        header: t('table.columns.actions'),
        cell: ({ row }) => {
          const resource = row.original
          const resourceId = String(resource.resource_id || resource.id || '')
          const resourceUrl = getResourceOpenUrl(resource)
          const isLearner = user?.role === 'Learner'

          const viewButton = resourceUrl ? (
            <Button
              variant='ghost'
              size='icon'
              className='h-8 w-8 cursor-pointer'
              asChild
            >
              <a
                href={resourceUrl}
                target='_blank'
                rel='noopener noreferrer'
                aria-label={t('table.buttons.view')}
              >
                <Eye className='size-4' />
              </a>
            </Button>
          ) : null

          // For learners, show only eye icon if URL exists
          if (isLearner) {
            if (!viewButton) {
              return (
                <span className='text-muted-foreground text-sm'>
                  {t('common.dash')}
                </span>
              )
            }
            return viewButton
          }

          // For non-learners (Trainer, Admin, etc.), show full actions menu
          return (
            <div className='flex items-center gap-2'>
              {viewButton}
              {!isEmployer && (
                <Button
                  variant='ghost'
                  size='icon'
                  className='h-8 w-8 cursor-pointer'
                  onClick={() => {
                    setEditResource(resource)
                    setEditDialogOpen(true)
                  }}
                >
                  <Pencil className='size-4' />
                  <span className='sr-only'>{t('table.buttons.edit')}</span>
                </Button>
              )}
              {!isEmployer && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant='ghost'
                      size='icon'
                      className='h-8 w-8 cursor-pointer'
                    >
                      <EllipsisVertical className='size-4' />
                      <span className='sr-only'>{t('table.columns.actions')}</span>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align='end'>
                    {resourceUrl && (
                      <DropdownMenuItem className='cursor-pointer' asChild>
                        <a
                          href={resourceUrl}
                          target='_blank'
                          rel='noopener noreferrer'
                        >
                          <Download className='mr-2 size-4' />
                          {t('table.buttons.download')}
                        </a>
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                      variant='destructive'
                      className='cursor-pointer'
                      onClick={() => setDeleteResourceId(resourceId)}
                    >
                      <Trash2 className='mr-2 size-4' />
                      {t('table.buttons.delete')}
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          )
        },
      },
    ],
    [
      getJobTypeLabel,
      getResourceTypeLabel,
      isEmployer,
      t,
      user?.role,
    ]
  )

  const table = useReactTable({
    data: resources,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  })

  const resourceTypeFilter = table
    .getColumn('resource_type')
    ?.getFilterValue() as string

  if (isLoadingCourses || (isLoading && selectedCourseId)) {
    return (
      <div className='flex items-center justify-center h-64'>
        <div className='text-muted-foreground'>{t('table.states.loading')}</div>
      </div>
    )
  }

  return (
    <div className='w-full min-w-0 space-y-4'>
      <div className='flex w-full min-w-0 flex-wrap items-end gap-3'>
          <div className='w-full min-w-0 space-y-2 sm:w-64 sm:max-w-full'>
            <Label htmlFor='course-filter' className='text-sm font-medium'>
              {t('form.fields.course')}
            </Label>
            <Select
              value={selectedCourseId}
              onValueChange={setSelectedCourseId}
            >
              <SelectTrigger id='course-filter' className='w-full min-w-0 cursor-pointer'>
                <SelectValue placeholder={t('form.placeholders.selectCourse')} />
              </SelectTrigger>
              <SelectContent>
                {isLoadingCourses ? (
                  <div className='flex items-center justify-center p-2'>
                    <Loader2 className='h-4 w-4 animate-spin' />
                  </div>
                ) : courses.length > 0 ? (
                  courses.map((course) => (
                    <SelectItem
                      key={course.course_id}
                      value={String(course.course_id)}
                    >
                      {getCourseLabel(course)}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem value='' disabled>
                    {t('form.placeholders.noCourses')}
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>
          <div className='relative w-full min-w-0 sm:min-w-48 sm:flex-1 sm:basis-64 sm:max-w-md'>
            <Search className='pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground' />
            <Input
              placeholder={t('table.searchPlaceholder')}
              value={searchKeyword}
              onChange={(event) => setSearchKeyword(event.target.value)}
              className='w-full pl-9'
            />
          </div>
          <div className='flex shrink-0 items-center gap-2'>
            <Switch
              id='job-type-switch'
              checked={jobType === 'On'}
              onCheckedChange={(checked) => {
                const newJobType = checked ? 'On' : 'Off'
                setJobType(newJobType)
              }}
              className='shrink-0'
            />
            <Label htmlFor='job-type-switch' className='text-sm whitespace-nowrap'>
              {jobType
                ? `${t('table.filters.jobType.label')}: ${getJobTypeLabel(jobType)}`
                : `${t('table.filters.jobType.label')}: ${t('options.jobType.on')}/${t(
                    'options.jobType.off'
                  )}`}
            </Label>
          </div>
          <div className='w-full min-w-0 space-y-2 sm:w-52'>
            <Label
              htmlFor='resource-type-filter'
              className='text-sm font-medium'
            >
              {t('table.columns.resourceType')}
            </Label>
            <Select
              value={resourceTypeFilter || ''}
              onValueChange={(value) =>
                table
                  .getColumn('resource_type')
                  ?.setFilterValue(value === 'all' ? '' : value)
              }
            >
              <SelectTrigger
                className='w-full min-w-0 cursor-pointer'
                id='resource-type-filter'
              >
                <SelectValue placeholder={t('table.filters.resourceType.placeholder')} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='all'>
                  {t('table.filters.resourceType.allTypes')}
                </SelectItem>
                <SelectItem value='PDF'>{t('options.resourceType.pdf')}</SelectItem>
                <SelectItem value='WORD'>{t('options.resourceType.word')}</SelectItem>
                <SelectItem value='PPT'>{t('options.resourceType.ppt')}</SelectItem>
                <SelectItem value='Text'>{t('options.resourceType.text')}</SelectItem>
                <SelectItem value='Image'>{t('options.resourceType.image')}</SelectItem>
                <SelectItem value='Video'>{t('options.resourceType.video')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {!isLearner && !isEmployer && (
            <ResourceFormDialog
              open={dialogOpen}
              courseId={selectedCourseId}
              onOpenChange={setDialogOpen}
              onSuccess={() => {
                setDialogOpen(false)
                refetch()
              }}
              trigger={
                <Button type='button' className='w-full shrink-0 cursor-pointer sm:w-auto'>
                  <Plus className='mr-2 h-4 w-4 shrink-0' />
                  {t('table.buttons.addResource')}
                </Button>
              }
            />
          )}
      </div>

      <div className='min-w-0 overflow-x-auto rounded-md border'>
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead key={header.id}>
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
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
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id}>
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext()
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className='h-24 text-center'
                >
                  {t('table.states.empty')}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      {resources.length > 0 && <DataTablePagination table={table} />}

      {/* Edit Resource Dialog */}
      <ResourceFormDialog
        open={editDialogOpen}
        onOpenChange={(open) => {
          setEditDialogOpen(open)
          if (!open) setEditResource(null)
        }}
        onSuccess={() => {
          setEditDialogOpen(false)
          setEditResource(null)
          refetch()
        }}
        resource={editResource}
        mode="edit"
      />

      <AlertDialog
        open={deleteResourceId !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteResourceId(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('table.confirm.deleteTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('table.confirm.deleteBody')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{tCommon('cancel')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteConfirm}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {t('table.buttons.delete')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
