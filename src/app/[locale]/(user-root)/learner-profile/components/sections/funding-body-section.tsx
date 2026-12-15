"use client";

import { formatDateUK } from "@/utils/date-format"
import { useTranslations } from "next-intl";
import { Controller, useFormContext } from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { LearnerData } from "@/store/api/learner/types";
import { AWARDING_BODY_OPTIONS } from "@/app/[locale]/(admin-root)/course-builder/course/constants/course-constants";
import {
  FUNDING_BODY_OPTIONS,
  LEARNER_PROFILE_SELECT_EMPTY,
  onLearnerProfileSelectChange,
} from "@/config/learner-profile-dropdowns";

interface FundingBodySectionProps {
  learner: LearnerData;
  canEdit?: boolean;
}

export function FundingBodySection({ learner, canEdit = false }: FundingBodySectionProps) {
  const t = useTranslations("learnerProfile");
  const form = useFormContext();
  const fundingBody = learner.funding_body || "-";
  const awardingBody = (learner as { awarding_body?: string }).awarding_body || "-";
  const registrationNumber = (learner as { registration_number?: string }).registration_number || "-";
  const registrationDate = (learner as { registration_date?: string }).registration_date || "-";
  const laraCode = (learner as { lara_code?: string }).lara_code || "-";

  const formatDate = (date: string | undefined | null): string => {
    if (!date || date === "-") return "-";
    try {
      const d = new Date(date);
      return formatDateUK(d, String(date));
    } catch {
      return date;
    }
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader className="px-4 sm:px-6">
        <CardTitle className="text-base sm:text-lg">{t("sections.fundingBody.title")}</CardTitle>
      </CardHeader>
      <CardContent className="px-4 sm:px-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.fundingBody.fundingBody")}</Label>
            {canEdit ? (
              <>
                <Controller
                  control={form.control}
                  name="funding_body"
                  render={({ field }) => {
                    const value = typeof field.value === "string" ? field.value : "";
                    const options =
                      value && !(FUNDING_BODY_OPTIONS as readonly string[]).includes(value)
                        ? [value, ...FUNDING_BODY_OPTIONS]
                        : [...FUNDING_BODY_OPTIONS];
                    return (
                      <Select
                        value={value || LEARNER_PROFILE_SELECT_EMPTY}
                        onValueChange={(v) =>
                          onLearnerProfileSelectChange(v, value, field.onChange)
                        }
                      >
                        <SelectTrigger className="min-h-10 w-full">
                          <SelectValue placeholder="Select funding body" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={LEARNER_PROFILE_SELECT_EMPTY}>
                            Select funding body
                          </SelectItem>
                          {options.map((body) => (
                            <SelectItem key={body} value={body}>
                              {body}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  }}
                />
                {form.formState.errors.funding_body && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.funding_body.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {fundingBody}
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.fundingBody.awardingBody")}</Label>
            {canEdit ? (
              <>
                <Controller
                  control={form.control}
                  name="awarding_body"
                  render={({ field }) => {
                    const value = typeof field.value === "string" ? field.value : "";
                    // Keep values saved before the list existed selectable.
                    const options =
                      value && !(AWARDING_BODY_OPTIONS as readonly string[]).includes(value)
                        ? [value, ...AWARDING_BODY_OPTIONS]
                        : AWARDING_BODY_OPTIONS;
                    return (
                      <Select
                        value={value || LEARNER_PROFILE_SELECT_EMPTY}
                        onValueChange={(v) =>
                          onLearnerProfileSelectChange(v, value, field.onChange)
                        }
                      >
                        <SelectTrigger className="min-h-10 w-full">
                          <SelectValue placeholder={t("sections.fundingBody.selectAwardingBody")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={LEARNER_PROFILE_SELECT_EMPTY}>
                            {t("sections.fundingBody.selectAwardingBody")}
                          </SelectItem>
                          {options.map((body) => (
                            <SelectItem key={body} value={body}>
                              {body}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  }}
                />
                {form.formState.errors.awarding_body && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.awarding_body.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {awardingBody}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 mt-4">
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.fundingBody.registrationNumber")}</Label>
            {canEdit ? (
              <>
                <Input
                  type="text"
                  {...form.register("registration_number")}
                  className="min-h-10"
                />
                {form.formState.errors.registration_number && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.registration_number.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {registrationNumber}
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.fundingBody.registrationDate")}</Label>
            {canEdit ? (
              <>
                <Input
                  type="date"
                  {...form.register("registration_date")}
                  className="min-h-10"
                />
                {form.formState.errors.registration_date && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.registration_date.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {formatDate(registrationDate)}
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.fundingBody.laraCode")}</Label>
            {canEdit ? (
              <>
                <Input
                  type="text"
                  {...form.register("lara_code")}
                  className="min-h-10"
                />
                {form.formState.errors.lara_code && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.lara_code.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {laraCode}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
