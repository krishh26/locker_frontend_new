"use client"

import { useState, useEffect, useMemo, useCallback } from "react"
import { useForm, Controller, Control } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"
import { useRouter } from "@/i18n/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Checkbox } from "@/components/ui/checkbox"
// Using Card for alerts since alert component may not exist
import { Lock, Loader2 } from "lucide-react"
import { toast } from "sonner"
import {
  useGetFormDataDetailsQuery,
  useSubmitFormMutation,
} from "@/store/api/forms/formsApi"
import { useAppSelector } from "@/store/hooks"
import type { FormField } from "@/store/api/forms/types"
import { MAX_UPLOAD_FILE_SIZE_BYTES } from "@/lib/upload-limits"
import { FileUploadField } from "./file-upload-field"
import { SignatureInput } from "./signature-input"
import { useTranslations } from "next-intl"
import { RichTextContent } from "@/components/forms/rich-text-content"
import {
  TODAY_DATE_PRESET,
  fieldWidthClass,
  isDisplayOnlyField,
  isTodayDateField,
} from "@/components/forms/field-types"
import {
  buildCoursePresetMap,
  buildLearnerPresetMap,
  buildLineManagerPresetMap,
  getTodayDateValue,
} from "@/components/forms/preset-values"
import { useGetLearnerDetailsQuery } from "@/store/api/learner/learnerApi"
import { withActiveLearnerData } from "@/store/api/learner/filter-active-courses"
import { TableField } from "@/components/forms/table-field"
import { StatementField } from "@/components/forms/statement-field"
import { useTemplateResolver } from "@/components/forms/template-variables"
import {
  buildTableAnswer,
  isTableAnswerComplete,
  parseTableAnswer,
} from "@/components/forms/table-utils"
import type { TableAnswer } from "@/store/api/forms/types"
import {
  LEARNER_FORM_PDF_CONTENT_ID,
  type FormPdfSnapshot,
} from "../utils/export-form-pdf"

type FieldValue = string | string[] | File | TableAnswer | undefined

export type FormExportApi = {
  getSnapshot: (meta: { formName: string; description?: string }) => FormPdfSnapshot
}

interface DynamicFormRendererProps {
  formId: string
  fields: FormField[]
  /** Where to go after submit/draft; defaults to learner forms list */
  returnTo?: string
  onExportApiChange?: (api: FormExportApi | null) => void
  /** Called after a successful submit/draft save to leave the page */
  onDone?: () => void
}

const getDynamicZodSchema = (
  fields: FormField[],
  t: (key: string, values?: Record<string, string>) => string
) => {
  const schemaObject: Record<string, z.ZodTypeAny> = {}

  fields.forEach((field) => {
    const { id, label, required, type } = field

    if (isDisplayOnlyField(type)) return

    let schema: z.ZodTypeAny

    switch (type) {
      case "email":
        schema = z.string().email(t("validation.email", { label }))
        break
      case "number":
        schema = z.coerce
          .number()
          .refine((val) => !isNaN(val), {
            message: t("validation.number", { label }),
          })
        break
      case "phone":
        schema = z
          .string()
          .regex(/^\+?[0-9]*$/, t("validation.phone", { label }))
        break
      case "checkbox":
        schema = z.array(z.string())
        break
      case "file":
        schema = z
          .instanceof(File, { message: t("validation.required", { label }) })
          .optional()
          .refine(
            (file) => {
              if (!required) return true
              return file !== undefined
            },
            { message: t("validation.required", { label }) }
          )
          .refine(
            (file) => {
              if (!file) return true
              return file.size <= MAX_UPLOAD_FILE_SIZE_BYTES
            },
            { message: t("validation.fileTooLarge", { label }) }
          )
        break
      case "signature":
        schema = z.any().optional()
        break
      case "table":
        schema = z.any().refine(
          (value) => !required || isTableAnswerComplete(field.table, parseTableAnswer(value)),
          { message: t("validation.tableIncomplete", { label }) }
        )
        break
      case "textfield": // Handle API's "textfield" type
      case "text":
      default:
        schema = z.string()
        break
    }

    if (required && type !== "file" && type !== "signature" && type !== "table") {
      if (z.string().safeParse("").success) {
        schema = (schema as z.ZodString).min(1, t("validation.required", { label }))
      }
    }

    schemaObject[id] = schema
  })

  return z.object(schemaObject)
}

export function DynamicFormRenderer({
  formId,
  fields: allFields,
  returnTo = "/learner-forms",
  onExportApiChange,
  onDone,
}: DynamicFormRendererProps) {
  const fields = useMemo(
    () => allFields.filter((field) => !isDisplayOnlyField(field.type)),
    [allFields]
  )
  const t = useTranslations("learnerFormSubmit")
  const router = useRouter()
  const user = useAppSelector((state) => state.auth.user)
  const learner = useAppSelector((state) => state.auth.learner)
  const isEmployer = user?.role === "Employer";
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDraftLoading, setIsDraftLoading] = useState(false)
  const redirectAfterSave = returnTo || "/learner-forms"

  const validationSchema = getDynamicZodSchema(fields, t)

  const { data: formDataDetails } = useGetFormDataDetailsQuery(
    {
      formId,
      userId: (user?.user_id as string | number) || 0,
    },
    {
      skip: !user?.user_id,
      refetchOnMountOrArgChange: true,
      refetchOnReconnect: true,
    }
  )

  const [submitForm] = useSubmitFormMutation()

  const isLocked = formDataDetails?.data?.is_locked || false

  const {
    handleSubmit,
    control,
    reset,
    formState: {},
    getValues,
  } = useForm({
    resolver: zodResolver(validationSchema),
    mode: "onSubmit",
    defaultValues: fields.reduce((acc, field) => {
      acc[field.id] = field.type === "checkbox" ? [] : field.type === "table" ? {} : ""
      return acc
    }, {} as Record<string, FieldValue>),
  })

  // Auto-fill for the learner themselves, or for trainer/admin viewing a learner
  // (the learner dashboard stores the viewed learner in auth.learner).
  const canAutofill = user?.role === "Learner" || !!learner

  // The persisted auth.learner can be stale (or missing course/trainer data), so always
  // load the learner's current record and fall back to the stored copy while it loads.
  const learnerIdRaw = user?.role === "Learner" ? user?.learner_id : learner?.learner_id
  const learnerId = Number(learnerIdRaw)
  const { data: learnerDetails } = useGetLearnerDetailsQuery(learnerId, {
    skip: !Number.isFinite(learnerId) || learnerId <= 0,
    refetchOnMountOrArgChange: true,
  })
  const presetLearner = useMemo(
    () => (learnerDetails?.data ? withActiveLearnerData(learnerDetails.data) : learner),
    [learnerDetails, learner]
  )

  const presetMap = useMemo(() => {
    const map: Record<string, string | number | null | undefined> = {}
    if (!user) return map

    // Prefer the learner record so trainer/admin get the learner's details, not their own.
    const source = presetLearner ?? (user.role === "Learner" ? user : null)
    if (!source) return map

    map.learnerFullName =
      `${source.first_name || ""} ${source.last_name || ""}`.trim() || undefined
    map.LearnerEmail = typeof source.email === "string" ? source.email : undefined
    map.LearnerPhoneNumber =
      typeof source.mobile === "string" ? source.mobile : undefined

    if (presetLearner) {
      Object.keys(presetLearner).forEach((key) => {
        const value = (presetLearner as Record<string, unknown>)[key]
        if (typeof value === "string" || typeof value === "number") {
          map[key] = value
        } else if (value === null || value === undefined) {
          map[key] = value
        }
      })
      Object.assign(
        map,
        buildLearnerPresetMap(presetLearner),
        buildCoursePresetMap(presetLearner),
        buildLineManagerPresetMap(presetLearner)
      )
    }
    return map
  }, [user, presetLearner])

  const resolveTemplate = useTemplateResolver()
  const templateValues = useMemo(
    () => (canAutofill ? presetMap : {}),
    [presetMap, canAutofill]
  )

  useEffect(() => {
    if (!onExportApiChange) return
    onExportApiChange({
      getSnapshot: ({ formName, description }) => ({
        formName,
        description,
        fields: allFields,
        values: getValues() as Record<string, unknown>,
        templateValues,
      }),
    })
    return () => onExportApiChange(null)
  }, [allFields, getValues, onExportApiChange, templateValues])

  // Learner data only auto-fills for the learner themselves; today's date applies to everyone.
  // Learner data auto-fills when a learner is in context; today's date applies to everyone.
  const getTablePresetValues = useCallback(
    () => ({
      ...(canAutofill ? presetMap : {}),
      [TODAY_DATE_PRESET]: getTodayDateValue(),
    }),
    [presetMap, canAutofill]
  )

  // Apply preset values and form data
  useEffect(() => {
    if (!user) return

    const defaultValues: Record<string, FieldValue> = {}

    fields.forEach((field) => {
      let defaultValue: FieldValue = ""

      if (field.type === "table") {
        defaultValue = {}
      } else if (canAutofill && field.presetField) {
        const presetValue = presetMap[field.presetField]
        if (presetValue !== undefined && presetValue !== null) {
          defaultValue = String(presetValue)
        } else {
          defaultValue = field.type === "checkbox" ? [] : ""
        }
      } else {
        defaultValue = field.type === "checkbox" ? [] : ""
      }

      defaultValues[field.id] = defaultValue
    })

     // Apply saved form data if available
     // API returns form_data as an object mapping field IDs to values
     if (formDataDetails?.data?.form_data && Object.keys(formDataDetails.data.form_data).length > 0) {
       Object.entries(formDataDetails.data.form_data).forEach(([key, value]) => {
         const fieldDef = fields.find((f) => f.id === key)
         if (!fieldDef) return

         if (fieldDef.type === "table") {
           defaultValues[key] = parseTableAnswer(value)
         } else if (fieldDef.type === "checkbox") {
           defaultValues[key] =
             typeof value === "string" && value
               ? value.split(",").map((v) => v.trim())
               : Array.isArray(value)
               ? value
               : []
         } else if (fieldDef.type === "signature") {
           // Try to parse signature as JSON if it's a string, otherwise use as-is
           try {
             const parsed = typeof value === "string" && value ? JSON.parse(value) : value
             if (parsed && typeof parsed === "object" && parsed.dataURL) {
               defaultValues[key] = parsed
             } else if (value) {
               defaultValues[key] = String(value)
             }
           } catch {
             // If parsing fails, treat as string
             if (value) {
               defaultValues[key] = String(value)
             }
           }
         } else if (value !== null && value !== undefined && value !== "") {
           defaultValues[key] = String(value)
         }
       })
     }

    // Locked forms keep the date they were completed on; otherwise it is always today.
    const tablePresetValues = getTablePresetValues()
    fields.forEach((field) => {
      if (isTodayDateField(field) && (!isLocked || !defaultValues[field.id])) {
        defaultValues[field.id] = getTodayDateValue()
      }
      if (field.type === "table") {
        defaultValues[field.id] = buildTableAnswer(
          field.table,
          parseTableAnswer(defaultValues[field.id]),
          tablePresetValues,
          isLocked
        )
      }
    })

    reset(defaultValues)
  }, [fields, formDataDetails, user, canAutofill, presetMap, getTablePresetValues, reset, isLocked])

  const onSubmit = async (data: Record<string, unknown>) => {
    if (!user?.user_id) return

    setIsSubmitting(true)

    try {
      // Build form_data object mapping field IDs to values
      const formDataObject: Record<string, string> = {}
      const fileFields: Record<string, File> = {}

      Object.entries(data).forEach(([key, value]) => {
        if (value instanceof File) {
          // Files will be handled separately
          fileFields[key] = value
        } else if (
          value &&
          typeof value === "object" &&
          !Array.isArray(value)
        ) {
          // Handle signature objects - stringify them
          formDataObject[key] = JSON.stringify(value)
        } else if (Array.isArray(value)) {
          // Handle checkbox arrays - join with comma
          formDataObject[key] = (value as string[]).join(",")
        } else {
          // Handle regular string/number values - include empty strings
          formDataObject[key] = String(value ?? "")
        }
      })

      console.log("🚀 ~ onSubmit ~ formDataObject:", formDataObject)

      // Always use FormData (even without files)
      const formData = new FormData()
      formData.append("form_id", String(formId))
      formData.append("user_id", String(user.user_id))
      formData.append("form_data", JSON.stringify(formDataObject))
      if (user.role === "Learner") {
        formData.append("submit", "true")
      }

      // Append files if any
      Object.entries(fileFields).forEach(([key, file]) => {
        formData.append(key, file, file.name)
      })

      await submitForm({
        formId: String(formId),
        userId: String(user.user_id),
        formData,
        submit: user.role === "Learner",
      }).unwrap()

      toast.success(t("toast.submitSuccess"))

      if (user.role === "Learner") {
        setTimeout(() => {
          router.push(redirectAfterSave)
          if (onDone) onDone()
          else router.push("/learner-forms")
        }, 2000)
      }
    } catch (error: unknown) {
      const errorMessage =
        error &&
        typeof error === "object" &&
        "data" in error &&
        typeof (error as { data?: { message?: string } }).data?.message ===
          "string"
          ? (error as { data: { message: string } }).data.message
          : t("toast.submitFailed")
      toast.error(errorMessage)
    } finally {
      setIsSubmitting(false)
    }
  }

  const onSaveAsDraft = async () => {
    if (!user?.user_id) return

    setIsDraftLoading(true)

    try {
      const data = getValues()

      // Build form_data object mapping field IDs to values
      const formDataObject: Record<string, string> = {}
      const fileFields: Record<string, File> = {}

      Object.entries(data).forEach(([key, value]) => {
        if (value instanceof File) {
          fileFields[key] = value
        } else if (
          value &&
          typeof value === "object" &&
          !Array.isArray(value)
        ) {
          formDataObject[key] = JSON.stringify(value)
        } else if (Array.isArray(value)) {
          formDataObject[key] = (value as string[]).join(",")
        } else {
          formDataObject[key] = String(value || "")
        }
      })

      // Always use FormData (even without files)
      const formData = new FormData()
      formData.append("form_id", String(formId))
      formData.append("user_id", String(user.user_id))
      formData.append("form_data", JSON.stringify(formDataObject))
      formData.append("submit", "false")

      // Append files if any
      Object.entries(fileFields).forEach(([key, file]) => {
        formData.append(key, file, file.name)
      })

      await submitForm({
        formId: String(formId),
        userId: String(user.user_id),
        formData,
        submit: false,
      }).unwrap()

      toast.success(t("toast.draftSuccess"))
      setTimeout(() => {
        router.push(redirectAfterSave)
        if (onDone) onDone()
        else router.push("/learner-forms")
      }, 2000)
    } catch (error: unknown) {
      const errorMessage =
        error &&
        typeof error === "object" &&
        "data" in error &&
        typeof (error as { data?: { message?: string } }).data?.message ===
          "string"
          ? (error as { data: { message: string } }).data.message
          : t("toast.draftFailed")
      toast.error(errorMessage)
    } finally {
      setIsDraftLoading(false)
    }
  }

  const onClear = () => {
    const tablePresetValues = getTablePresetValues()
    reset(
      fields.reduce((acc, field) => {
        acc[field.id] = isTodayDateField(field)
          ? getTodayDateValue()
          : field.type === "table"
          ? buildTableAnswer(field.table, {}, tablePresetValues)
          : field.type === "checkbox"
          ? []
          : ""
        return acc
      }, {} as Record<string, FieldValue>)
    )
  }

  if (allFields.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="rounded-md bg-muted p-4">
            <p className="text-sm text-muted-foreground">
              {t("form.noFields")}
            </p>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card>
      <CardHeader>
        {isLocked && (
          <div className="mt-4 rounded-md border border-secondary p-4">
            <div className="flex items-start gap-2">
              <Lock className="h-4 w-4 mt-0.5" />
              <p className="text-sm">
                {t("form.lockedMessage")}
              </p>
            </div>
          </div>
        )}
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div
            id={LEARNER_FORM_PDF_CONTENT_ID}
            className="grid grid-cols-1 md:grid-cols-12 gap-4"
          >
            {allFields.map((field) => (
              <div key={field.id} className={fieldWidthClass(field.width)}>
                {field.type === "richtext" ? (
                  <RichTextContent html={field.content} values={templateValues} />
                ) : field.type === "spacer" ? (
                  <div className="h-6" aria-hidden />
                ) : (
                <Controller
                  name={field.id}
                  control={control}
                  render={({ field: controllerField, fieldState }) => {
                    const error = !!fieldState.error
                    const errorMessage = fieldState.error?.message

                    switch (field.type) {
                      case "statement": {
                        // The answer stores the exact statement agreed to, so it stays the same if names change later.
                        const agreedText =
                          typeof controllerField.value === "string" ? controllerField.value : ""
                        const currentText = resolveTemplate(field.content || "", templateValues)
                        return (
                          <div className="space-y-2">
                            <StatementField
                              id={field.id}
                              required={field.required}
                              text={agreedText || currentText}
                              checked={Boolean(agreedText)}
                              onCheckedChange={(checked) =>
                                controllerField.onChange(checked ? currentText : "")
                              }
                              disabled={isLocked}
                              error={error}
                            />
                            {errorMessage && (
                              <p className="text-sm text-destructive">
                                {errorMessage}
                              </p>
                            )}
                          </div>
                        )
                      }

                      case "table":
                        return (
                          <div className="space-y-2">
                            {field.content?.replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").trim() ? (
                              <RichTextContent html={field.content} values={templateValues} />
                            ) : field.label?.trim() ? (
                              <Label>
                                {field.label}
                                {field.required && (
                                  <span className="text-destructive ml-1">*</span>
                                )}
                              </Label>
                            ) : null}
                            <TableField
                              config={field.table}
                              value={parseTableAnswer(controllerField.value)}
                              onChange={controllerField.onChange}
                              disabled={isLocked}
                              error={error}
                              idPrefix={field.id}
                            />
                            {errorMessage && (
                              <p className="text-sm text-destructive">
                                {errorMessage}
                              </p>
                            )}
                          </div>
                        )

                      case "text":
                      case "textfield": // API returns "textfield" instead of "text"
                      case "email":
                      case "number":
                      case "phone":
                        return (
                          <div className="space-y-2">
                            <Label htmlFor={field.id}>
                              {field.label}
                              {field.required && (
                                <span className="text-destructive ml-1">*</span>
                              )}
                            </Label>
                            <Input
                              {...controllerField}
                              id={field.id}
                              type={
                                field.type === "number"
                                  ? "number"
                                  : field.type === "email"
                                  ? "email"
                                  : "text"
                              }
                              placeholder={field.placeholder}
                              disabled={isLocked}
                              className={error ? "border-destructive" : ""}
                              value={String(controllerField.value || "")}
                            />
                            {errorMessage && (
                              <p className="text-sm text-destructive">
                                {errorMessage}
                              </p>
                            )}
                          </div>
                        )

                      case "textarea":
                        return (
                          <div className="space-y-2">
                            <Label htmlFor={field.id}>
                              {field.label}
                              {field.required && (
                                <span className="text-destructive ml-1">*</span>
                              )}
                            </Label>
                            <Textarea
                              {...controllerField}
                              id={field.id}
                              placeholder={field.placeholder}
                              disabled={isLocked}
                              className={error ? "border-destructive" : ""}
                              rows={4}
                              value={String(controllerField.value || "")}
                            />
                            {errorMessage && (
                              <p className="text-sm text-destructive">
                                {errorMessage}
                              </p>
                            )}
                          </div>
                        )

                      case "select":
                        return (
                          <div className="space-y-2">
                            <Label htmlFor={field.id}>
                              {field.label}
                              {field.required && (
                                <span className="text-destructive ml-1">*</span>
                              )}
                            </Label>
                            <Select
                              value={String(controllerField.value || "")}
                              onValueChange={controllerField.onChange}
                              disabled={isLocked}
                            >
                              <SelectTrigger
                                id={field.id}
                                className={error ? "border-destructive" : ""}
                              >
                                <SelectValue placeholder={field.placeholder} />
                              </SelectTrigger>
                              <SelectContent>
                                {field.options?.map((opt, i) => (
                                  <SelectItem key={i} value={opt.value}>
                                    {opt.label}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            {errorMessage && (
                              <p className="text-sm text-destructive">
                                {errorMessage}
                              </p>
                            )}
                          </div>
                        )

                      case "radio":
                        return (
                          <div className="space-y-2">
                            <Label>
                              {field.label}
                              {field.required && (
                                <span className="text-destructive ml-1">*</span>
                              )}
                            </Label>
                            <RadioGroup
                              value={String(controllerField.value || "")}
                              onValueChange={controllerField.onChange}
                              disabled={isLocked}
                            >
                              {field.options?.map((opt, i) => (
                                <div
                                  key={i}
                                  className="flex items-center space-x-2"
                                >
                                  <RadioGroupItem
                                    value={opt.value}
                                    id={`${field.id}-${i}`}
                                  />
                                  <Label
                                    htmlFor={`${field.id}-${i}`}
                                    className="font-normal cursor-pointer"
                                  >
                                    {opt.label}
                                  </Label>
                                </div>
                              ))}
                            </RadioGroup>
                            {errorMessage && (
                              <p className="text-sm text-destructive">
                                {errorMessage}
                              </p>
                            )}
                          </div>
                        )

                      case "checkbox":
                        return (
                          <div className="space-y-2">
                            <Label>
                              {field.label}
                              {field.required && (
                                <span className="text-destructive ml-1">*</span>
                              )}
                            </Label>
                            <div className="space-y-2">
                              {field.options?.map((opt, i) => (
                                <div
                                  key={i}
                                  className="flex items-center space-x-2"
                                >
                                  <Checkbox
                                    id={`${field.id}-${i}`}
                                    checked={
                                      (Array.isArray(controllerField.value) &&
                                        controllerField.value.includes(
                                          opt.value
                                        )) ||
                                      false
                                    }
                                    onCheckedChange={(checked) => {
                                      const valueArr = Array.isArray(
                                        controllerField.value
                                      )
                                        ? controllerField.value
                                        : []
                                      if (checked) {
                                        controllerField.onChange([
                                          ...valueArr,
                                          opt.value,
                                        ])
                                      } else {
                                        controllerField.onChange(
                                          valueArr.filter(
                                            (v) => v !== opt.value
                                          )
                                        )
                                      }
                                    }}
                                    disabled={isLocked}
                                  />
                                  <Label
                                    htmlFor={`${field.id}-${i}`}
                                    className="font-normal cursor-pointer"
                                  >
                                    {opt.label}
                                  </Label>
                                </div>
                              ))}
                            </div>
                            {errorMessage && (
                              <p className="text-sm text-destructive">
                                {errorMessage}
                              </p>
                            )}
                          </div>
                        )

                      case "date":
                        return (
                          <div className="space-y-2">
                            <Label htmlFor={field.id}>
                              {field.label}
                              {field.required && (
                                <span className="text-destructive ml-1">*</span>
                              )}
                            </Label>
                            <Input
                              {...controllerField}
                              id={field.id}
                              type="date"
                              disabled={isLocked || isTodayDateField(field)}
                              className={error ? "border-destructive" : ""}
                              value={
                                controllerField.value &&
                                typeof controllerField.value === "string"
                                  ? new Date(controllerField.value)
                                      .toISOString()
                                      .split("T")[0]
                                  : ""
                              }
                            />
                            {errorMessage && (
                              <p className="text-sm text-destructive">
                                {errorMessage}
                              </p>
                            )}
                          </div>
                        )

                      case "file":
                        return (
                          <FileUploadField
                            name={field.id}
                            control={
                              control as Control<
                                Record<
                                  string,
                                  string | string[] | File | undefined
                                >
                              >
                            }
                            label={field.label}
                            required={field.required}
                            error={errorMessage}
                            disabled={isLocked}
                          />
                        )

                      case "signature":
                        return (
                          <>
                          <SignatureInput
                            name={field.id}
                            control={
                              control as unknown as Control<
                                Record<
                                  string,
                                  string | string[] | File | undefined
                                >
                              >
                            }
                            label={field.label}
                            required={field.required}
                            error={errorMessage}
                            disabled={
                              isLocked ||
                              (field.signatureRole &&
                                user?.role !== field.signatureRole) ||
                              false
                            }
                          />
                          {field.signatureRole && user?.role !== field.signatureRole && (
                            <p className="text-xs text-muted-foreground">
                              {t("form.signatureRoleOnly", { role: field.signatureRole })}
                            </p>
                          )}
                          </>
                        )

                      default:
                        return (
                          <div className="space-y-2">
                            <Label htmlFor={field.id}>
                              {field.label}
                              {field.required && (
                                <span className="text-destructive ml-1">*</span>
                              )}
                            </Label>
                            <Input
                              {...controllerField}
                              id={field.id}
                              placeholder={field.placeholder}
                              disabled={isLocked}
                              className={error ? "border-destructive" : ""}
                              value={String(controllerField.value || "")}
                            />
                            {errorMessage && (
                              <p className="text-sm text-destructive">
                                {errorMessage}
                              </p>
                            )}
                          </div>
                        )
                    }
                  }}
                />
                )}
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-4 pt-4 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={onClear}
              disabled={isLocked || isSubmitting || isDraftLoading || isEmployer}
            >
              {t("form.clearForm")}
            </Button>

            {user?.role === "Learner" && (
              <Button
                type="button"
                variant="outline"
                onClick={onSaveAsDraft}
                disabled={isDraftLoading || isLocked || isSubmitting || isEmployer}
              >
                {isDraftLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t("form.saving")}
                  </>
                ) : (
                  t("form.saveAsDraft")
                )}
              </Button>
            )}

            <Button
              type="submit"
              disabled={isSubmitting || isLocked || isDraftLoading || isEmployer}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("form.submitting")}
                </>
              ) : (
                t("form.submit")
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
