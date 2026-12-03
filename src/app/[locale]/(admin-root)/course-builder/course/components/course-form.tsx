/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * CourseForm Component
 * 
 * Main form component for creating and editing courses
 * Supports multi-step forms for Qualification/Standard (2 steps) and Gateway (1 step)
 * Step 0: Validates and saves course details (creates in new mode, updates in edit mode)
 * Step 1: Validates and updates units/modules
 */

"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowLeft, ArrowRight, Loader2 } from "lucide-react";
import { useAppSelector } from "@/store/hooks";
import { selectAuthUser } from "@/store/slices/authSlice";
import { selectMasterAdminOrganisationId } from "@/store/slices/orgContextSlice";
import { isMasterAdmin } from "@/utils/permissions";
import type { CourseFormData, CourseCoreType } from "@/store/api/course/types";
import {
  useCreateCourseMutation,
  useUpdateCourseMutation,
  useGetCourseQuery,
  useGetCoursesQuery,
  useGetGatewayCoursesQuery,
} from "@/store/api/course/courseApi";
import { useGetOrganisationsQuery } from "@/store/api/organisations/organisationApi";
import { getStepValidationSchema } from "../schemas/course-validation";
import { CourseDetailsForm } from "./course-details-form";
import { CourseUnitsModulesStep } from "./course-units-modules-step";
import { GatewayQuestionsStep } from "./gateway-components/gateway-questions-step";
import { COURSE_TYPE_CONFIG, type GatewayCourse } from "../constants/course-constants";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { cn, compareLabels } from "@/lib/utils";
import { removeEmptyStrings } from "../constants/course-constants";
import { isForbiddenError } from "@/store/api/baseQuery";
import { useCourseAutosave } from "../hooks/use-course-autosave";

interface CourseFormProps {
  courseType: CourseCoreType;
  courseId?: string | null;
  initialStep?: number;
  isViewMode?: boolean;
}

const getSteps = (courseType: CourseCoreType, t: (key: string) => string) => {
  if (courseType === "Gateway") {
    return [t("course.steps.courseDetails")];
  }
  return [t("course.steps.courseDetails"), t("course.steps.unitsModules")];
};

function getInitialStep(courseType: CourseCoreType, initialStep?: number): number {
  if (courseType === "Gateway") return 0;
  return initialStep === 1 ? 1 : 0;
}

function mapCourseToForm(data: any, fallbackType: CourseCoreType): CourseFormData {
  const apiCourseCoreType = (data.course_core_type || fallbackType) as CourseCoreType;
  return {
    course_name: data.course_name || "",
    course_code: data.course_code || "",
    course_type: data.course_type || "",
    course_core_type: apiCourseCoreType,
    level: data.level || "",
    sector: data.sector || "",
    qualification_type: data.qualification_type || "",
    qualification_status: data.qualification_status || "",
    guided_learning_hours: data.guided_learning_hours || "",
    total_credits: data.total_credits || "",
    duration_period: data.duration_period || "",
    duration_value: data.duration_value ? Number(data.duration_value) : 0,
    operational_start_date: data.operational_start_date || "",
    recommended_minimum_age: data.recommended_minimum_age || "",
    overall_grading_type: data.overall_grading_type || "",
    permitted_delivery_types: data.permitted_delivery_types || "",
    professional_certification: data.professional_certification || "",
    two_page_standard_link: data.two_page_standard_link || "",
    assessment_plan_link: data.assessment_plan_link || "",
    brand_guidelines: data.brand_guidelines || "",
    active: typeof data.active === "boolean"
      ? data.active
      : ((data.active as any) === "Yes" || (data.active as any) === true),
    included_in_off_the_job: typeof data.included_in_off_the_job === "boolean"
      ? data.included_in_off_the_job
      : (data.included_in_off_the_job === "Yes" || data.included_in_off_the_job === true),
    awarding_body: data.awarding_body || "No Awarding Body",
    assigned_gateway_id: data.assigned_gateway_id || null,
    assigned_gateway_name: data.assigned_gateway_name || "",
    organisation_id: data.organisation_id != null ? Number(data.organisation_id) : undefined,
    questions: data.questions || [],
    assigned_standards: data.assigned_standards || [],
    units: data.units || [],
  };
}

export function CourseForm({ courseType, courseId, initialStep, isViewMode = false }: CourseFormProps) {
  const t = useTranslations("courseBuilder");
  const router = useRouter();
  const authUser = useAppSelector(selectAuthUser);
  const masterAdminOrgId = useAppSelector(selectMasterAdminOrganisationId);
  const [activeStep, setActiveStep] = useState(() =>
    getInitialStep(courseType, initialStep)
  );
  const [currentCourseId, setCurrentCourseId] = useState<string | null>(courseId || null);
  const [templateCourseId, setTemplateCourseId] = useState<number | null>(null);
  const isEditMode = !!currentCourseId;
  const courseIdNumber = currentCourseId ? Number(currentCourseId) : undefined;

  // API hooks
  const { data: courseData, isLoading: isLoadingCourse } = useGetCourseQuery(
    courseIdNumber!,
    { skip: !isEditMode || !courseIdNumber }
  );
  const showTemplatePicker = !courseId && !currentCourseId;
  const { data: courseListData, isLoading: isLoadingCourseList, isError: isCourseListError } = useGetCoursesQuery(
    {
      page: 1,
      page_size: 500,
      core_type: courseType,
      scope: "organisation",
      status: "active",
    },
    { skip: !showTemplatePicker }
  );
  const templateCourses = useMemo(
    () =>
      (courseListData?.data ?? [])
        .filter((course) => course.course_core_type === courseType)
        .sort((a, b) =>
          (a.course_name || "").localeCompare(b.course_name || "", undefined, {
            sensitivity: "base",
          })
        ),
    [courseListData, courseType]
  );
  const templateCourseIdNumber = templateCourseId ?? undefined;
  const { data: templateCourseData, isFetching: isLoadingTemplate, isError: isTemplateError } = useGetCourseQuery(
    templateCourseIdNumber!,
    { skip: !showTemplatePicker || !templateCourseIdNumber }
  );
  const [createCourse, { isLoading: isCreating }] = useCreateCourseMutation();
  const [updateCourse, { isLoading: isUpdating }] = useUpdateCourseMutation();
  const { data: gatewayCoursesData } = useGetGatewayCoursesQuery();
  const { data: organisationsData } = useGetOrganisationsQuery(
    { page: 1, limit: 500 },
    { skip: !isMasterAdmin(authUser) || isEditMode }
  );
  const organisations = [...(organisationsData?.data ?? [])].sort((a, b) =>
    compareLabels(a.name, b.name),
  );

  // Transform gateway courses data to match GatewayCourse interface
  const gatewayCourses: GatewayCourse[] = gatewayCoursesData?.data?.map((course) => ({
    course_id: course.course_id,
    course_name: course.course_name,
    course_code: course.course_code,
    level: course.level,
    active: course.active || false,
  })) || [];

  const isLoading = isLoadingCourse || isCreating || isUpdating;

  // Default form values
  const defaultFormValues: CourseFormData = useMemo(
    () => {
      // For Qualification courses, add default blank unit with one learning outcome and one assessment criteria
      const defaultUnits = courseType === "Qualification" 
        ? [
            {
              id: Date.now(),
              title: "",
              mandatory: true,
              unit_ref: "",
              level: null,
              glh: null,
              credit_value: null,
              subUnit: [
                {
                  id: Date.now() + 1,
                  code: "",
                  title: "",
                  type: "to-do" as const,
                  showOrder: 1,
                  timesMet: 0,
                  topics: [
                    {
                      id: Date.now() + 2,
                      title: "",
                      description: "",
                      type: "Knowledge",
                      showOrder: 1,
                      code: "1.1",
                    },
                  ],
                },
              ],
            },
          ]
        : [];

      // MasterAdmin: use org context when viewing an org; else no prefill (must select via dropdown).
      // Non-MasterAdmin: prefill first assigned org.
      const prefilledOrgId = isMasterAdmin(authUser)
        ? (masterAdminOrgId ?? authUser?.assignedOrganisationIds?.[0])
        : authUser?.assignedOrganisationIds?.length
          ? authUser.assignedOrganisationIds[0]
          : undefined;
      return {
        course_name: "",
        course_code: "",
        course_core_type: courseType,
        level: "",
        sector: "",
        guided_learning_hours: "",
        total_credits: "",
        duration_period: "",
        duration_value: null,
        operational_start_date: "",
        recommended_minimum_age: "",
        overall_grading_type: "",
        brand_guidelines: "",
        qualification_type: "",
        qualification_status: "",
        permitted_delivery_types: "",
        professional_certification: "",
        two_page_standard_link: "",
        assessment_plan_link: "",
        course_type: "",
        active: true,
        included_in_off_the_job: true,
        awarding_body: "No Awarding Body",
        assigned_gateway_id: null,
        assigned_gateway_name: "",
        organisation_id: prefilledOrgId,
        questions: [],
        assigned_standards: [],
        units: defaultUnits,
      };
    },
    [courseType, authUser, masterAdminOrgId]
  );

  // Get step-aware validation schema - dynamically changes based on active step
  const stepValidationSchema = useMemo(
    () => getStepValidationSchema(courseType, activeStep),
    [courseType, activeStep]
  );

  // Initialize React Hook Form with dynamic resolver
  const form = useForm<CourseFormData>({
    resolver: zodResolver(stepValidationSchema as any) as any,
    defaultValues: defaultFormValues,
  });

  const {
    control,
    formState: { errors, isDirty },
    reset,
    watch,
    getValues,
    setValue,
    trigger,
    clearErrors,
  } = form;

  const courseCoreType = watch("course_core_type") || courseType;
  const courseTypeConfig = COURSE_TYPE_CONFIG[courseCoreType];

  const autosaveEnabled =
    Boolean(currentCourseId) &&
    activeStep === 1 &&
    !isViewMode &&
    courseCoreType !== "Gateway";

  const autosaveLabels = useMemo(
    () => ({
      autosaving: t("course.autosaving"),
      autosaved: t("course.autosaved"),
      autosaveFailed: t("course.autosaveFailed"),
    }),
    [t]
  );

  const { statusLabel: autosaveStatusLabel } = useCourseAutosave({
    enabled: autosaveEnabled,
    courseId: currentCourseId,
    courseCoreType,
    isDirty,
    isManualSaving: isCreating || isUpdating,
    getValues,
    reset,
    watch,
    labels: autosaveLabels,
  });

  // Load course data for edit mode
  useEffect(() => {
    if (isEditMode && courseData?.data) {
      const formData = mapCourseToForm(courseData.data, courseType);
      setValue("course_core_type", formData.course_core_type, { shouldValidate: false });

      setTimeout(() => {
        reset(formData);
      }, 0);
    }
  }, [isEditMode, courseData, courseType, reset, setValue]);

  // Fill the create form from a template. The template id is never stored as this course's id.
  useEffect(() => {
    if (!showTemplatePicker || !templateCourseData?.data || templateCourseData.data.course_id !== templateCourseId) {
      return;
    }
    const formData = mapCourseToForm(templateCourseData.data, courseType);
    reset(formData);
  }, [showTemplatePicker, templateCourseData, templateCourseId, courseType, reset]);

  useEffect(() => {
    if (isTemplateError) {
      toast.error(t("course.templateLoadFailed"));
    }
  }, [isTemplateError, t]);

  // Helper function to get step 0 field names for validation
  const getStep0FieldNames = (): (keyof CourseFormData)[] => {
    const baseFields: (keyof CourseFormData)[] = [
      "course_name",
      "course_code",
      "course_core_type",
      "level",
    ];
    // Require organisation_id for create for all roles (backend requires it; MasterAdmin uses org context or dropdown).
    const orgField: (keyof CourseFormData)[] =
      !isEditMode ? ["organisation_id"] : [];

    if (courseCoreType === "Qualification") {
      return [
        ...baseFields,
        ...orgField,
        "course_type",
        "brand_guidelines",
        "total_credits",
        "guided_learning_hours",
        "operational_start_date",
        "sector",
        "recommended_minimum_age",
        "overall_grading_type",
        "awarding_body",
        "active",
        "included_in_off_the_job",
      ];
    } else if (courseCoreType === "Standard") {
      return [
        ...baseFields,
        ...orgField,
        "duration_period",
        "duration_value",
        "two_page_standard_link",
        "assessment_plan_link",
        "assigned_gateway_id",
        "guided_learning_hours",
        "operational_start_date",
        "sector",
        "recommended_minimum_age",
        "overall_grading_type",
        "awarding_body",
        "active",
        "included_in_off_the_job",
      ];
    } else {
      // Gateway
      return [
        ...baseFields,
        ...orgField,
        "guided_learning_hours",
        "operational_start_date",
        "sector",
        "recommended_minimum_age",
        "overall_grading_type",
        "awarding_body",
        "active",
        "included_in_off_the_job",
      ];
    }
  };

  // Helper function to get step 1 field names for validation
  const getStep1FieldNames = (): (keyof CourseFormData)[] => {
    if (courseCoreType === "Gateway") {
      return ["questions", "assigned_standards"];
    }
    return ["units"];
  };

  // Handle step navigation with step-aware validation and save/update
  const handleNext = async () => {
    // Gateway courses: single step, submit directly
    if (courseCoreType === "Gateway") {
      const step0Fields = getStep0FieldNames();
      const isValid = await trigger([...step0Fields, "questions", "assigned_standards"] as any);
      if (!isValid) {
        toast.error(t("course.toast.fillRequired"));
        return;
      }

      try {
        const formData = watch();
        const data: CourseFormData = {
          ...formData,
          course_core_type: courseCoreType,
        };

        const finalStep0Data = removeEmptyStrings(data);

        if (isEditMode && courseIdNumber) {
          const result = await updateCourse({
            id: courseIdNumber,
            data: finalStep0Data,
          }).unwrap();
          if (result.status) {
            toast.success(t("course.toast.updateSuccess"));
            router.push("/course-builder");
          }
        } else {
          // Create: MasterAdmin can send organisation_id null (all orgs); others must send an org
          const orgId =
            finalStep0Data.organisation_id != null
              ? Number(finalStep0Data.organisation_id)
              : isMasterAdmin(authUser)
                ? (masterAdminOrgId ?? null)
                : undefined;
          if (!isMasterAdmin(authUser) && (orgId == null || orgId === undefined)) {
            toast.error(t("course.toast.orgRequired"));
            return;
          }
          const createPayload: CourseFormData = { ...finalStep0Data };
          (createPayload as Record<string, unknown>).organisation_id = orgId ?? null;
          const result = await createCourse(createPayload).unwrap();
          if (result.status) {
            toast.success(t("course.toast.createSuccess"));
            router.push("/course-builder");
          }
        }
      } catch (error: any) {
        if (isForbiddenError(error)) {
          toast.error(error?.data?.message ?? t("course.toast.noAccessUpdate"));
          return;
        }
        const errorMessage =
          error?.data?.error || error?.data?.message || t("course.toast.saveFailed");
        toast.error(errorMessage);
      }
      return;
    }

    if (activeStep === 0) {
      // Step 0: Validate only step 0 fields, then save/update course
      const step0Fields = getStep0FieldNames();
      const isValid = await trigger(step0Fields as any);
      if (!isValid) {
        return;
      }

      try {
        const formData = watch();
        const data: CourseFormData = {
          ...formData,
          course_core_type: courseCoreType,
        };

        // Remove step 1 fields for step 0 submission.
        // A template create keeps units so the new course is a copy, not an edit of the source.
        const step0Data = { ...data };
        delete (step0Data as any).course_id;
        if (!templateCourseId) {
          delete (step0Data as any).units;
        }
        delete (step0Data as any).questions;
        delete (step0Data as any).assigned_standards;
        const finalStep0Data = removeEmptyStrings(step0Data);

        if (isEditMode && courseIdNumber) {
          // Update existing course only if form is dirty (fields have changed)
          if (isDirty) {
            const result = await updateCourse({
              id: courseIdNumber,
              data: finalStep0Data,
            }).unwrap();

            if (result.status) {
              toast.success(t("course.toast.detailsSaved"));
              clearErrors(); // Clear all errors before moving to next step
              setActiveStep((prev) => prev + 1);
              queueMicrotask(() => {
                if (currentCourseId) {
                  router.replace(
                    `/course-builder/course?id=${currentCourseId}&step=1`
                  );
                }
              });
            }
          } else {
            // No changes, just move to next step
            clearErrors();
            setActiveStep((prev) => prev + 1);
            queueMicrotask(() => {
              if (currentCourseId) {
                router.replace(
                  `/course-builder/course?id=${currentCourseId}&step=1`
                );
              }
            });
          }
        } else {
          // Create: MasterAdmin can send organisation_id null (all orgs); others must send an org
          const orgId =
            finalStep0Data.organisation_id != null
              ? Number(finalStep0Data.organisation_id)
              : isMasterAdmin(authUser)
                ? (masterAdminOrgId ?? null)
                : undefined;
          if (!isMasterAdmin(authUser) && (orgId == null || orgId === undefined)) {
            toast.error(t("course.toast.orgRequired"));
            return;
          }
          const createPayload: CourseFormData = { ...finalStep0Data };
          (createPayload as Record<string, unknown>).organisation_id = orgId ?? null;
          const result = await createCourse(createPayload).unwrap();

          if (result.status && result.data?.course_id) {
            const newCourseId = String(result.data.course_id);
            setCurrentCourseId(newCourseId);
            clearErrors(); // Clear all errors before moving to next step
            setActiveStep((prev) => prev + 1);
            toast.success(t("course.toast.createSuccess"));
            // Defer URL update so React commits state first; avoids step reset on re-render
            queueMicrotask(() => {
              router.replace(`/course-builder/course?id=${newCourseId}&step=1`);
            });
          }
        }
      } catch (error: any) {
        if (isForbiddenError(error)) {
          toast.error(error?.data?.message ?? t("course.toast.noAccessUpdate"));
          return;
        }
        const errorMessage =
          error?.data?.error || error?.data?.message || t("course.toast.saveFailed");
        toast.error(errorMessage);
      }
    } else {
      // Step 1: Validate only step 1 fields, then update course
      const step1Fields = getStep1FieldNames();
      const isValid = await trigger(step1Fields as any);
      if (!isValid) {
        toast.error(t("course.toast.fillRequiredStep"));
        return;
      }

      if (!currentCourseId) {
        toast.error(t("course.toast.courseIdNotFound"));
        return;
      }

      try {
        const formData = watch();
        const data: CourseFormData = {
          ...formData,
          course_core_type: courseCoreType,
        };

        const finalStep1Data = removeEmptyStrings(data);

        const result = await updateCourse({
          id: Number(currentCourseId),
          data: finalStep1Data,
        }).unwrap();

        if (result.status) {
          toast.success(t("course.toast.updateSuccess"));
          router.push("/course-builder");
        }
      } catch (error: any) {
        if (isForbiddenError(error)) {
          toast.error(error?.data?.message ?? t("course.toast.noAccessUpdate"));
          return;
        }
        const errorMessage =
          error?.data?.error || error?.data?.message || t("course.toast.updateFailed");
        toast.error(errorMessage);
      }
    }
  };

  const handleBack = () => {
    // Clear errors when going back (no validation)
    clearErrors();
    setActiveStep((prev) => Math.max(0, prev - 1));
    // Keep URL in sync so step survives remount
    const nextStep = Math.max(0, activeStep - 1);
    queueMicrotask(() => {
      const base = "/course-builder/course";
      if (currentCourseId) {
        router.replace(`${base}?id=${currentCourseId}&step=${nextStep}`);
      } else {
        router.replace(`${base}?step=${nextStep}`);
      }
    });
  };

  // Render step content
  const renderStepContent = () => {
    if (courseCoreType === "Gateway") {
      return (
        <div className="space-y-4">
          <div>
            <h3 className="text-lg font-semibold mb-2">{t("course.steps.courseDetails")}</h3>
            <p className="text-sm text-muted-foreground mb-4">
              {t("course.stepDescGateway")}
            </p>
          </div>
          <GatewayQuestionsStep
            courseId={currentCourseId}
            courseCoreType={courseCoreType}
            control={control}
            setValue={(name: string, value: any) => setValue(name as any, value)}
            errors={errors}
            trigger={trigger}
            edit={isViewMode ? "view" : isEditMode ? "edit" : "create"}
          />
        </div>
      );
    }

    switch (activeStep) {
      case 0:
        return (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-semibold mb-2">{t("course.steps.courseDetails")}</h3>
              <p className="text-sm text-muted-foreground mb-4">
                {t("course.stepDescType", { type: courseCoreType.toLowerCase() })}
              </p>
            </div>
            {isMasterAdmin(authUser) && !isEditMode && (
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  {t("course.organisation")}
                </label>
                <Controller
                  name="organisation_id"
                  control={control}
                  render={({ field }) => (
                    <Select
                      value={field.value != null ? String(field.value) : "all"}
                      onValueChange={(v) => field.onChange(v === "all" ? null : (v ? Number(v) : null))}
                    >
                      <SelectTrigger className={cn(errors.organisation_id && "border-destructive")}>
                        <SelectValue placeholder={t("course.selectOrganisation")} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">{t("course.allOrganisations")}</SelectItem>
                        {organisations.map((org: { id: number; name: string }) => (
                          <SelectItem key={org.id} value={String(org.id)}>
                            {org.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
                <p className="text-xs text-muted-foreground">{t("course.organisationHelp")}</p>
                {errors.organisation_id && (
                  <p className="text-sm text-destructive">{errors.organisation_id.message}</p>
                )}
              </div>
            )}
            <CourseDetailsForm
              control={control}
              errors={errors}
              courseCoreType={courseCoreType}
              setValue={(name: any, value: any) => setValue(name, value)}
              gatewayCourses={gatewayCourses}
            />
          </div>
        );
      case 1:
        return (
            <CourseUnitsModulesStep
              courseId={currentCourseId}
              courseCoreType={courseCoreType}
              control={control}
              setValue={((name: string, value: any, options?: { shouldDirty?: boolean }) =>
                setValue(name as any, value, options)) as any}
              errors={errors}
            />
        );
      default:
        return null;
    }
  };

  const steps = getSteps(courseCoreType, t);

  if (isLoadingCourse) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {showTemplatePicker && (
        <div className="space-y-2">
          <label className="text-sm font-medium">{t("course.templateLabel")}</label>
          <Select
            value={templateCourseId != null ? String(templateCourseId) : "none"}
            onValueChange={(value) => {
              if (value === "none") {
                setTemplateCourseId(null);
                reset(defaultFormValues);
                return;
              }
              setTemplateCourseId(Number(value));
            }}
            disabled={isLoadingCourseList || isLoadingTemplate}
          >
            <SelectTrigger>
              <SelectValue placeholder={t("course.templatePlaceholder")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{t("course.templateNone")}</SelectItem>
              {templateCourses.map((course) => (
                <SelectItem key={course.course_id} value={String(course.course_id)}>
                  {course.course_name}
                  {course.course_code ? ` (${course.course_code})` : ""}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">
            {isLoadingTemplate
              ? t("course.templateLoading")
              : isCourseListError
                ? t("course.templateListFailed")
                : templateCourses.length === 0 && !isLoadingCourseList
                  ? t("course.templateEmpty")
                  : t("course.templateHelp")}
          </p>
        </div>
      )}

      {/* Course Type Badge */}
      <div className="flex items-center justify-end">
        <Badge variant="outline" className="px-3 py-1.5">
          {t("course.courseTypeBadge", { label: courseTypeConfig.label })}
        </Badge>
      </div>

      {/* Stepper */}
      {steps.length > 1 && (
        <Card className="p-4">
          <div className="flex items-center justify-between">
            {steps.map((step, index) => (
              <div key={step} className="flex items-center flex-1">
                <div className="flex flex-col items-center flex-1">
                  <div
                    className={cn(
                      "flex items-center justify-center w-8 h-8 rounded-full border-2 transition-colors",
                      index === activeStep
                        ? "border-primary bg-primary text-primary-foreground"
                        : index < activeStep
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted bg-muted text-muted-foreground"
                    )}
                  >
                    {index < activeStep ? (
                      <svg
                        className="w-4 h-4"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    ) : (
                      index + 1
                    )}
                  </div>
                  <span
                    className={cn(
                      "mt-2 text-xs font-medium",
                      index === activeStep
                        ? "text-primary"
                        : index < activeStep
                        ? "text-primary"
                        : "text-muted-foreground"
                    )}
                  >
                    {step}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={cn(
                      "flex-1 h-0.5 mx-4",
                      index < activeStep ? "bg-primary" : "bg-muted"
                    )}
                  />
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Step Content */}
      <Card className="p-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!isViewMode) {
              handleNext();
            }
          }}
        >
          <fieldset disabled={isViewMode} className="min-w-0 border-0 p-0 m-0">
            {renderStepContent()}
          </fieldset>

          {/* Action Buttons */}
          <div className="flex items-center justify-between mt-8 pt-6 border-t">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                if (isViewMode && activeStep === 0) {
                  router.push("/course-builder");
                  return;
                }
                handleBack();
              }}
              disabled={
                !isViewMode &&
                (activeStep === 0 || isLoading || courseCoreType === "Gateway")
              }
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              {isViewMode && activeStep === 0
                ? t("course.backToList")
                : t("course.back")}
            </Button>

            <div className="flex items-center gap-3">
              {autosaveEnabled && autosaveStatusLabel ? (
                <span className="text-xs text-muted-foreground" aria-live="polite">
                  {autosaveStatusLabel}
                </span>
              ) : null}

              {isViewMode ? (
                activeStep < steps.length - 1 && courseCoreType !== "Gateway" ? (
                  <Button
                    type="button"
                    onClick={() => {
                      clearErrors();
                      setActiveStep((prev) => prev + 1);
                    }}
                  >
                    {t("course.next")}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                ) : (
                  <span />
                )
              ) : (
                <Button type="submit" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      {t("course.saving")}
                    </>
                  ) : (
                    <>
                      {activeStep === steps.length - 1 || courseCoreType === "Gateway"
                        ? t("course.submit")
                        : t("course.next")}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </form>
      </Card>
    </div>
  );
}
