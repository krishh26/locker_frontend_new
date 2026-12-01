// Field types that only show content and never collect an answer.
export const DISPLAY_ONLY_FIELD_TYPES = ["richtext", "spacer"] as const;

export const SIGNATURE_ROLES = ["Learner", "Assessor", "Employer"] as const;

export type SignatureRole = (typeof SIGNATURE_ROLES)[number];

export const isDisplayOnlyField = (type: string): boolean =>
  (DISPLAY_ONLY_FIELD_TYPES as readonly string[]).includes(type);

export const hasRichText = (html?: string): boolean => {
  if (!html) return false;
  return html.replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").trim().length > 0;
};

export type FieldWidth = "full" | "threeQuarters" | "twoThirds" | "half" | "third" | "quarter";

export const FIELD_WIDTHS: FieldWidth[] = ["full", "threeQuarters", "twoThirds", "half", "third", "quarter"];

// Grid column span for a field inside a `grid-cols-1 md:grid-cols-12` container.
export const fieldWidthClass = (width?: string): string => {
  switch (width) {
    case "threeQuarters":
      return "col-span-1 md:col-span-9";
    case "twoThirds":
      return "col-span-1 md:col-span-8";
    case "half":
      return "col-span-1 md:col-span-6";
    case "third":
      return "col-span-1 md:col-span-4";
    case "quarter":
      return "col-span-1 md:col-span-3";
    default:
      return "col-span-1 md:col-span-12";
  }
};

// Date preset that is always filled with the day the form is completed and cannot be edited.
export const TODAY_DATE_PRESET = "todayDate";

export const isTodayDateField = (field: { presetField?: string }): boolean =>
  field.presetField === TODAY_DATE_PRESET;
