"use client";

import { formatDateUK } from "@/utils/date-format"
import { useRef, useState, useEffect } from "react";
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
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { useUploadLearnerAvatarMutation } from "@/store/api/learner/learnerApi";
import { getRandomColor } from "@/app/[locale]/(learner-root)/forum/utils/randomColor";
import { toast } from "sonner";
import { Loader2, Camera } from "lucide-react";
import type { LearnerData } from "@/store/api/learner/types";
import { MAX_UPLOAD_FILE_SIZE_BYTES } from "@/lib/upload-limits";
import {
  ETHNICITY_OPTIONS,
  GENDER_OPTIONS,
  LEARNER_DISABILITY_OPTIONS,
  LEARNING_DIFFICULTY_OPTIONS,
  LEARNER_PROFILE_SELECT_EMPTY,
  onLearnerProfileSelectChange,
} from "@/config/learner-profile-dropdowns";
import { ProfileEnumSelect } from "../profile-enum-select";

interface AboutYouSectionProps {
  learner: LearnerData;
  canEdit?: boolean;
}

export function AboutYouSection({ learner, canEdit = false }: AboutYouSectionProps) {
  const t = useTranslations("learnerProfile");
  const form = useFormContext();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [uploadAvatar, { isLoading: isUploading }] = useUploadLearnerAvatarMutation();

  const avatarUrl = previewImage || learner.avatar?.url || null;
  const avatarColor = getRandomColor(learner.user_name?.toLowerCase().charAt(0));
  const initials = `${learner.first_name?.charAt(0) || ""}${
    learner.last_name?.charAt(0) || ""
  }`.toUpperCase();

  // Clear preview when learner data updates (after successful upload)
  useEffect(() => {
    if (learner.avatar?.url && previewImage) {
      // If we have a new avatar URL from the server, clear the preview
      setPreviewImage(null);
    }
  }, [learner.avatar?.url, previewImage]);

  const handleAvatarClick = () => {
    if (canEdit && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      
      // Validate file type
      if (!file.type.startsWith("image/")) {
        toast.error(t("sections.aboutYou.avatarInvalidFile"));
        return;
      }

      // Validate file size
      if (file.size > MAX_UPLOAD_FILE_SIZE_BYTES) {
        toast.error(t("sections.aboutYou.avatarTooLarge"));
        return;
      }

      // Show preview
      const imageUrl = URL.createObjectURL(file);
      setPreviewImage(imageUrl);

      try {
        await uploadAvatar({
          learnerId: learner.learner_id,
          file,
        }).unwrap();
        toast.success(t("sections.aboutYou.avatarSuccess"));
      } catch (error) {
        console.error("Failed to upload avatar:", error);
        toast.error(t("sections.aboutYou.avatarFailed"));
        setPreviewImage(null);
      }
    }
  };

  const formatDate = (date: string | undefined | null): string => {
    if (!date) return "-";
    try {
      const d = new Date(date);
      return formatDateUK(d, String(date));
    } catch {
      return date;
    }
  };

  const firstName = learner.first_name || "-";
  const lastName = learner.last_name || "-";
  const userName = learner.user_name || "-";
  const email = learner.email || "-";
  const telephone = (learner as { telephone?: string }).telephone || "-";
  const mobile = learner.mobile || "-";
  const dob = formatDate((learner as { dob?: string }).dob);
  const gender = (learner as { gender?: string }).gender || "-";
  const nationalInsNo = learner.national_ins_no || "-";
  const ethnicity = (learner as { ethnicity?: string }).ethnicity || "-";
  const learnerDisability = (learner as { learner_disability?: string }).learner_disability || "-";
  const learnerDifficulty = (learner as { learner_difficulity?: string }).learner_difficulity || "-";
  const initialAssessmentNumeracy = (learner as { Initial_Assessment_Numeracy?: string }).Initial_Assessment_Numeracy || "-";
  const initialAssessmentLiteracy = (learner as { Initial_Assessment_Literacy?: string }).Initial_Assessment_Literacy || "-";
  const initialAssessmentICT = (learner as { Initial_Assessment_ICT?: string }).Initial_Assessment_ICT || "-";

  return (
    <Card className="overflow-hidden">
      <CardHeader className="px-4 sm:px-6">
        <CardTitle className="text-base sm:text-lg">{t("sections.aboutYou.title")}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6 px-4 sm:px-6">
        {/* Photo Upload Section */}
        <div className="flex flex-col items-center justify-center py-4">
          <div className="relative">
            <Avatar
              className={`h-30 w-30 border-2 border-border sm:h-37.5 sm:w-37.5 cursor-pointer transition-opacity hover:opacity-80 ${
                canEdit ? "" : "cursor-default"
              } ${isUploading ? "opacity-50" : ""}`}
              onClick={handleAvatarClick}
              style={{
                backgroundColor: avatarUrl ? "transparent" : avatarColor,
                borderRadius: "0",
              }}
            >
              {avatarUrl && (
                <AvatarImage
                  src={avatarUrl}
                  alt={`${learner.first_name} ${learner.last_name}`}
                  className="object-cover"
                />
              )}
              <AvatarFallback
                className="text-4xl font-semibold text-white"
                style={{ backgroundColor: avatarColor }}
              >
                {initials}
              </AvatarFallback>
            </Avatar>
            {canEdit && (
              <>
                <div className="absolute bottom-0 right-0 p-2 bg-primary text-primary-foreground rounded-full shadow-md cursor-pointer hover:bg-primary/90 transition-colors">
                  {isUploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Camera className="h-4 w-4" />
                  )}
                </div>
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  className="hidden"
                  onChange={handleImageChange}
                  disabled={isUploading}
                />
              </>
            )}
          </div>
          {canEdit && (
            <p className="mt-2 text-sm text-muted-foreground text-center">
              {t("sections.aboutYou.clickToUpload")}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.aboutYou.firstName")}</Label>
            {canEdit ? (
              <>
                <Input
                  type="text"
                  {...form.register("first_name")}
                  className="min-h-10"
                />
                {form.formState.errors.first_name && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.first_name.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {firstName}
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.aboutYou.lastName")}</Label>
            {canEdit ? (
              <>
                <Input
                  type="text"
                  {...form.register("last_name")}
                  className="min-h-10"
                />
                {form.formState.errors.last_name && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.last_name.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {lastName}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.aboutYou.username")}</Label>
            {canEdit ? (
              <>
                <Input
                  type="text"
                  {...form.register("user_name")}
                  className="min-h-10"
                />
                {form.formState.errors.user_name && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.user_name.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {userName}
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.aboutYou.email")}</Label>
            {canEdit ? (
              <>
                <Input
                  type="email"
                  {...form.register("email")}
                  className="min-h-10"
                />
                {form.formState.errors.email && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.email.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {email}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.aboutYou.telephone")}</Label>
            {canEdit ? (
              <>
                <Input
                  type="tel"
                  {...form.register("telephone")}
                  className="min-h-10"
                />
                {form.formState.errors.telephone && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.telephone.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {telephone}
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.aboutYou.mobile")}</Label>
            {canEdit ? (
              <>
                <Input
                  type="tel"
                  {...form.register("mobile")}
                  className="min-h-10"
                />
                {form.formState.errors.mobile && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.mobile.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {mobile}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.aboutYou.dateOfBirth")}</Label>
            {canEdit ? (
              <>
                <Input
                  type="date"
                  {...form.register("dob")}
                  className="min-h-10"
                />
                {form.formState.errors.dob && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.dob.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {dob}
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.aboutYou.gender")}</Label>
            {canEdit ? (
              <>
                <Controller
                  control={form.control}
                  name="gender"
                  render={({ field }) => {
                    const value = typeof field.value === "string" ? field.value : "";
                    const options =
                      value && !(GENDER_OPTIONS as readonly string[]).includes(value)
                        ? [value, ...GENDER_OPTIONS]
                        : [...GENDER_OPTIONS];
                    return (
                      <Select
                        value={value || LEARNER_PROFILE_SELECT_EMPTY}
                        onValueChange={(v) =>
                          onLearnerProfileSelectChange(v, value, field.onChange)
                        }
                      >
                        <SelectTrigger className="min-h-10 w-full">
                          <SelectValue placeholder="Select gender" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={LEARNER_PROFILE_SELECT_EMPTY}>
                            Select gender
                          </SelectItem>
                          {options.map((option) => (
                            <SelectItem key={option} value={option}>
                              {option}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  }}
                />
                {form.formState.errors.gender && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.gender.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {gender}
              </div>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.aboutYou.nationalInsuranceNo")}</Label>
            {canEdit ? (
              <>
                <Input
                  type="text"
                  {...form.register("national_ins_no")}
                  className="min-h-10"
                />
                {form.formState.errors.national_ins_no && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.national_ins_no.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {nationalInsNo}
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.aboutYou.ethnicity")}</Label>
            <ProfileEnumSelect
              name="ethnicity"
              options={ETHNICITY_OPTIONS}
              canEdit={canEdit}
              viewValue={ethnicity}
            />
            {canEdit && form.formState.errors.ethnicity && (
              <p className="text-destructive text-sm">
                {form.formState.errors.ethnicity.message as string}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.aboutYou.learnerDisability")}</Label>
            <ProfileEnumSelect
              name="learner_disability"
              options={LEARNER_DISABILITY_OPTIONS}
              canEdit={canEdit}
              viewValue={learnerDisability}
            />
            {canEdit && form.formState.errors.learner_disability && (
              <p className="text-destructive text-sm">
                {form.formState.errors.learner_disability.message as string}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.aboutYou.learningDifficulties")}</Label>
            <ProfileEnumSelect
              name="learner_difficulity"
              options={LEARNING_DIFFICULTY_OPTIONS}
              canEdit={canEdit}
              viewValue={learnerDifficulty}
            />
            {canEdit && form.formState.errors.learner_difficulity && (
              <p className="text-destructive text-sm">
                {form.formState.errors.learner_difficulity.message as string}
              </p>
            )}
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.aboutYou.initialAssessmentNumeracy")}</Label>
            {canEdit ? (
              <>
                <Input
                  type="text"
                  {...form.register("Initial_Assessment_Numeracy")}
                  className="min-h-10"
                />
                {form.formState.errors.Initial_Assessment_Numeracy && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.Initial_Assessment_Numeracy.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {initialAssessmentNumeracy}
              </div>
            )}
          </div>
          <div className="space-y-2">
            <Label className="text-sm font-medium">{t("sections.aboutYou.initialAssessmentLiteracy")}</Label>
            {canEdit ? (
              <>
                <Input
                  type="text"
                  {...form.register("Initial_Assessment_Literacy")}
                  className="min-h-10"
                />
                {form.formState.errors.Initial_Assessment_Literacy && (
                  <p className="text-destructive text-sm">
                    {form.formState.errors.Initial_Assessment_Literacy.message as string}
                  </p>
                )}
              </>
            ) : (
              <div className="flex items-center">
                {initialAssessmentLiteracy}
              </div>
            )}
          </div>
        </div>

        {initialAssessmentICT && initialAssessmentICT !== "-" && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="space-y-2">
              <Label className="text-sm font-medium">{t("sections.aboutYou.initialAssessmentICT")}</Label>
              {canEdit ? (
                <>
                  <Input
                    type="text"
                    {...form.register("Initial_Assessment_ICT")}
                    className="min-h-10"
                  />
                  {form.formState.errors.Initial_Assessment_ICT && (
                    <p className="text-destructive text-sm">
                      {form.formState.errors.Initial_Assessment_ICT.message as string}
                    </p>
                  )}
                </>
              ) : (
                <div className="flex items-center">
                  {initialAssessmentICT}
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

