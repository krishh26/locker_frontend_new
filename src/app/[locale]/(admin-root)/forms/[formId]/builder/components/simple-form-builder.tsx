'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useTranslations } from 'next-intl'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import type { SimpleFormField } from '@/store/api/forms/types'
import { ComponentItem } from './component-item'
import { PresetItem } from './preset-item'
import { FormFieldCard } from './form-field-card'
import { fieldWidthClass } from '@/components/forms/field-types'
import { createDefaultTable } from '@/components/forms/table-utils'

function uuidv4(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
}

const COMPONENT_TYPES = [
  'richtext', 'spacer', 'table', 'statement', 'text', 'email', 'phone', 'number', 'textarea', 'select', 'radio', 'checkbox', 'date', 'file',
  'signature', 'signature-learner', 'signature-assessor', 'signature-employer',
] as const

const SIGNATURE_COMPONENT_ROLES: Record<string, string> = {
  'signature-learner': 'Learner',
  'signature-assessor': 'Assessor',
  'signature-employer': 'Employer',
}

const COMPONENT_ICONS: Record<string, string> = {
  richtext: '🅰️',
  spacer: '↕️',
  table: '📊',
  statement: '✅',
  text: '📝',
  email: '📧',
  phone: '📞',
  number: '🔢',
  textarea: '📄',
  select: '📋',
  radio: '🔘',
  checkbox: '☑️',
  date: '📅',
  file: '📎',
  signature: '✍️',
  'signature-learner': '✍️',
  'signature-assessor': '✍️',
  'signature-employer': '✍️',
}

interface SimpleFormBuilderProps {
  initialFields?: SimpleFormField[]
  onChange?: (fields: SimpleFormField[]) => void
}

export function SimpleFormBuilder({
  initialFields = [],
  onChange,
}: SimpleFormBuilderProps) {
  const t = useTranslations('forms.builder.palette')
  const tTable = useTranslations('forms.builder.tableEditor')
  const [formFields, setFormFields] = useState<SimpleFormField[]>(initialFields)
  const [editingField, setEditingField] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState<'components' | 'presets'>(
    'components'
  )
  const [isDraggingFromPalette, setIsDraggingFromPalette] = useState(false)
  const insertIndexRef = useRef<number | null>(null)

  const simpleComponents = (COMPONENT_TYPES as readonly string[]).map((type) => ({
    type,
    label: t(`componentLabels.${type}` as 'componentLabels.text'),
    icon: COMPONENT_ICONS[type] ?? '✍️',
  }))

  useEffect(() => {
    setFormFields(initialFields)
  }, [initialFields])

  const sensors = useSensors(
    // A small distance keeps clicks on the card buttons from starting a drag.
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  )

  const handleDragEnd = useCallback(
    ({ active, over }: DragEndEvent) => {
      if (!over || active.id === over.id) return

      const oldIndex = formFields.findIndex((f) => f.id === active.id)
      const newIndex = formFields.findIndex((f) => f.id === over.id)
      if (oldIndex === -1 || newIndex === -1) return

      const newFields = arrayMove(formFields, oldIndex, newIndex)
      setFormFields(newFields)
      onChange?.(newFields)
    },
    [formFields, onChange]
  )

  const handlePaletteDragStart = useCallback(() => {
    setIsDraggingFromPalette(true)
  }, [])

  const handlePaletteDragEnd = useCallback(() => {
    setIsDraggingFromPalette(false)
  }, [])

  const addField = useCallback(
    (newField: SimpleFormField, index?: number | null) => {
      const at =
        index == null || index < 0 || index > formFields.length
          ? formFields.length
          : index
      const updatedFields = [
        ...formFields.slice(0, at),
        newField,
        ...formFields.slice(at),
      ]
      setFormFields(updatedFields)
      onChange?.(updatedFields)
      setEditingField(newField.id)
    },
    [formFields, onChange]
  )

  const buildComponentField = useCallback(
    (componentType: string): SimpleFormField => {
      const DEFAULT_LABEL_TYPES = ['richtext', 'spacer', 'table', 'statement', 'text', 'email', 'phone', 'number', 'textarea', 'select', 'radio', 'checkbox', 'date', 'file', 'signature', 'signature-learner', 'signature-assessor', 'signature-employer'] as const
      const DEFAULT_PLACEHOLDER_TYPES = ['text', 'email', 'phone', 'number', 'textarea', 'date', 'file'] as const

      const getDefaultLabel = (type: string): string => {
        if (DEFAULT_LABEL_TYPES.includes(type as (typeof DEFAULT_LABEL_TYPES)[number])) {
          return t(`defaultLabels.${type}` as 'defaultLabels.text')
        }
        return t('defaultLabels.default')
      }

      const getDefaultPlaceholder = (type: string): string => {
        if (DEFAULT_PLACEHOLDER_TYPES.includes(type as (typeof DEFAULT_PLACEHOLDER_TYPES)[number])) {
          return t(`defaultPlaceholders.${type}` as 'defaultPlaceholders.text')
        }
        return t('defaultPlaceholders.default')
      }

      const needsOptions = (type: string): boolean =>
        ['select', 'radio', 'checkbox'].includes(type)

      if (componentType === 'richtext') {
        return {
          id: uuidv4(),
          type: componentType,
          label: getDefaultLabel(componentType),
          content: `<p>${t('defaultRichTextContent')}</p>`,
          required: false,
          width: 'full',
        }
      }
      if (componentType === 'table') {
        return {
          id: uuidv4(),
          type: componentType,
          label: getDefaultLabel(componentType),
          required: false,
          width: 'full',
          table: createDefaultTable((n) => tTable('defaultColumn', { n })),
        }
      }
      if (componentType === 'spacer') {
        return {
          id: uuidv4(),
          type: 'spacer',
          label: getDefaultLabel('spacer'),
          required: false,
          width: 'full',
        }
      }
      if (SIGNATURE_COMPONENT_ROLES[componentType]) {
        const role = SIGNATURE_COMPONENT_ROLES[componentType]
        return {
          id: uuidv4(),
          type: 'signature',
          label: getDefaultLabel(componentType),
          signatureRole: role,
          required: false,
          width: 'full',
        }
      }
      if (componentType === 'statement') {
        return {
          id: uuidv4(),
          type: componentType,
          label: getDefaultLabel(componentType),
          // Raw so ICU formatting leaves the {variable} tokens untouched.
          content: t.raw('defaultStatementContent'),
          required: true,
          width: 'full',
        }
      }
      return {
        id: uuidv4(),
        type: componentType,
        label: getDefaultLabel(componentType),
        placeholder: getDefaultPlaceholder(componentType),
        required: false,
        width: 'full',
        ...(needsOptions(componentType) && {
          options: [
            { label: t('optionLabel', { n: 1 }), value: 'option_1' },
            { label: t('optionLabel', { n: 2 }), value: 'option_2' },
            { label: t('optionLabel', { n: 3 }), value: 'option_3' },
          ],
        }),
      }
    },
    [t, tTable]
  )

  const addComponent = useCallback(
    (componentType: string) => addField(buildComponentField(componentType)),
    [addField, buildComponentField]
  )

  const addPreset = useCallback(
    (presetField: SimpleFormField) => addField({ ...presetField, id: uuidv4() }),
    [addField]
  )

  const handleFormAreaDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      setIsDraggingFromPalette(false)

      const componentType = e.dataTransfer.getData('application/component-type')
      const presetData = e.dataTransfer.getData('application/preset-field')

      const index = insertIndexRef.current
      insertIndexRef.current = null

      if (presetData) {
        try {
          addField({ ...(JSON.parse(presetData) as SimpleFormField), id: uuidv4() }, index)
        } catch (error) {
          console.error('Error parsing preset data:', error)
        }
      } else if (componentType) {
        addField(buildComponentField(componentType), index)
      }
    },
    [addField, buildComponentField]
  )

  const handleInsertIndex = useCallback((index: number) => {
    insertIndexRef.current = index
  }, [])

  const handleFormAreaDragOver = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault()
      e.dataTransfer.dropEffect = 'copy'
      insertIndexRef.current = formFields.length
    },
    [formFields.length]
  )

  const updateField = useCallback(
    (fieldId: string, updates: Partial<SimpleFormField>) => {
      const updatedFields = formFields.map((field) =>
        field.id === fieldId ? { ...field, ...updates } : field
      )
      setFormFields(updatedFields)
      onChange?.(updatedFields)
    },
    [formFields, onChange]
  )

  const deleteField = useCallback(
    (fieldId: string) => {
      const updatedFields = formFields.filter((field) => field.id !== fieldId)
      setFormFields(updatedFields)
      onChange?.(updatedFields)
      setEditingField(null)
    },
    [formFields, onChange]
  )

  const duplicateField = useCallback(
    (fieldId: string) => {
      const fieldToDuplicate = formFields.find((f) => f.id === fieldId)
      if (fieldToDuplicate) {
        const newField: SimpleFormField = {
          ...fieldToDuplicate,
          id: uuidv4(),
          label: `${fieldToDuplicate.label} ${t('copySuffix')}`,
        }
        const fieldIndex = formFields.findIndex((f) => f.id === fieldId)
        const updatedFields = [
          ...formFields.slice(0, fieldIndex + 1),
          newField,
          ...formFields.slice(fieldIndex + 1),
        ]
        setFormFields(updatedFields)
        onChange?.(updatedFields)
      }
    },
    [formFields, onChange, t]
  )

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <div className='flex h-full gap-4 bg-muted/30'>
        {/* Component Palette */}
        <Card className='w-72 shrink-0 sticky top-4 self-start max-h-[calc(100vh-2rem)] flex flex-col overflow-hidden'>
          <CardContent className='p-4 flex-1 min-h-0 overflow-y-auto'>
            {/* Tab Toggle */}
            <div className='flex items-center justify-between mb-4'>
              <Button
                variant='ghost'
                size='sm'
                onClick={() => setActiveTab('components')}
                disabled={activeTab === 'components'}
              >
                <ChevronLeft className='h-4 w-4' />
              </Button>
              <h3 className='text-sm font-semibold'>
                {activeTab === 'components' ? `📦 ${t('components')}` : `✨ ${t('presets')}`}
              </h3>
              <Button
                variant='ghost'
                size='sm'
                onClick={() => setActiveTab('presets')}
                disabled={activeTab === 'presets'}
              >
                <ChevronRight className='h-4 w-4' />
              </Button>
            </div>

            <p className='text-xs text-muted-foreground mb-4 text-center'>
              {activeTab === 'components'
                ? t('dragComponents')
                : t('choosePresets')}
            </p>

            <div className='space-y-2'>
              {activeTab === 'components' ? (
                simpleComponents.map((item) => (
                  <ComponentItem
                    key={item.type}
                    component={item}
                    onDragStart={handlePaletteDragStart}
                    onDragEnd={handlePaletteDragEnd}
                    onAdd={addComponent}
                    addLabel={t('addToForm')}
                  />
                ))
              ) : (
                <PresetItem
                  onDragStart={handlePaletteDragStart}
                  onDragEnd={handlePaletteDragEnd}
                  onAdd={addPreset}
                />
              )}
            </div>
          </CardContent>
        </Card>

        {/* Form Area */}
        <div className='flex-1 h-full min-w-0'>
          <Card className='h-full flex flex-col'>
            <CardContent className='p-6 flex flex-col flex-1 min-h-0'>
              <div className='mb-4 shrink-0'>
                <h3 className='text-lg font-semibold'>🎨 {t('formBuilderTitle')}</h3>
                <p className='text-sm text-muted-foreground'>
                  {t('formBuilderHint')}
                </p>
              </div>

              <div className='flex-1 min-h-0'>
                <FormArea
                  fields={formFields}
                  editingField={editingField}
                  onFieldEdit={setEditingField}
                  onFieldUpdate={updateField}
                  onFieldDelete={deleteField}
                  onFieldDuplicate={duplicateField}
                  onDrop={handleFormAreaDrop}
                  onDragOver={handleFormAreaDragOver}
                  onInsertIndex={handleInsertIndex}
                  isDraggingFromPalette={isDraggingFromPalette}
                  dropHere={t('dropHere')}
                  dropHint={t('dropHint')}
                />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DndContext>
  )
}

interface FormAreaProps {
  fields: SimpleFormField[]
  editingField: string | null
  onFieldEdit: (fieldId: string | null) => void
  onFieldUpdate: (fieldId: string, updates: Partial<SimpleFormField>) => void
  onFieldDelete: (fieldId: string) => void
  onFieldDuplicate: (fieldId: string) => void
  onDrop: (e: React.DragEvent<HTMLDivElement>) => void
  onDragOver: (e: React.DragEvent<HTMLDivElement>) => void
  onInsertIndex: (index: number) => void
  isDraggingFromPalette: boolean
  dropHere: string
  dropHint: string
}

function FormArea({
  fields,
  editingField,
  onFieldEdit,
  onFieldUpdate,
  onFieldDelete,
  onFieldDuplicate,
  onDrop,
  onDragOver,
  onInsertIndex,
  isDraggingFromPalette,
  dropHere,
  dropHint,
}: FormAreaProps) {
  if (fields.length === 0) {
    return (
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        className={`h-full min-h-0 rounded-lg border-2 border-dashed p-12 flex flex-col items-center justify-center transition-colors ${
          isDraggingFromPalette
            ? 'border-primary bg-primary/5'
            : 'border-muted bg-muted'
        }`}
      >
        <div className='text-6xl mb-4'>🎯</div>
        <h4 className='text-lg font-semibold mb-2'>
          {dropHere}
        </h4>
        <p className='text-sm text-muted-foreground text-center max-w-md'>
          {dropHint}
        </p>
      </div>
    )
  }

  return (
    <div
      onDrop={onDrop}
      onDragOver={onDragOver}
      className={`h-full min-h-0 rounded-lg border-2 border-dashed p-6 pb-24 transition-colors overflow-y-auto ${
        isDraggingFromPalette ? 'border-primary bg-primary/5' : 'border-muted'
      }`}
    >
      <SortableContext items={fields.map((f) => f.id)} strategy={rectSortingStrategy}>
        <div className='grid grid-cols-1 md:grid-cols-12 gap-4 items-start'>
          {fields.map((field, index) => (
            <SortableFieldItem
              key={field.id}
              field={field}
              isEditing={editingField === field.id}
              onEdit={() => onFieldEdit(field.id)}
              onStopEdit={() => onFieldEdit(null)}
              onUpdate={(updates) => onFieldUpdate(field.id, updates)}
              onDelete={() => onFieldDelete(field.id)}
              onDuplicate={() => onFieldDuplicate(field.id)}
              onPaletteDragOver={(event) => {
                event.preventDefault()
                event.stopPropagation()
                const rect = event.currentTarget.getBoundingClientRect()
                const after = event.clientY > rect.top + rect.height / 2
                onInsertIndex(index + (after ? 1 : 0))
              }}
            />
          ))}
        </div>
      </SortableContext>
    </div>
  )
}

interface SortableFieldItemProps {
  field: SimpleFormField
  isEditing: boolean
  onEdit: () => void
  onStopEdit: () => void
  onUpdate: (updates: Partial<SimpleFormField>) => void
  onDelete: () => void
  onDuplicate: () => void
  onPaletteDragOver?: (event: React.DragEvent<HTMLDivElement>) => void
}

function SortableFieldItem({ field, isEditing, onPaletteDragOver, ...cardProps }: SortableFieldItemProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: field.id, disabled: isEditing })
  const nodeRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (isEditing) nodeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [isEditing])

  return (
    <div
      ref={(node) => {
        nodeRef.current = node
        setNodeRef(node)
      }}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      // The settings panel needs room, so a field being edited always spans the full row.
      className={`${isEditing ? 'col-span-1 md:col-span-12' : fieldWidthClass(field.width)} ${
        isDragging ? 'relative z-10 opacity-60' : ''
      }`}
      onDragOver={onPaletteDragOver}
    >
      <FormFieldCard
        field={field}
        isEditing={isEditing}
        dragHandle={{ ref: setActivatorNodeRef, ...attributes, ...listeners }}
        {...cardProps}
      />
    </div>
  )
}
