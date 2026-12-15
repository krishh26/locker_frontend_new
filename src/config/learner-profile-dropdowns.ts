/**
 * Learner profile dropdown options — values to be supplied by DA / admin configuration.
 * Add entries to each array when option lists are confirmed.
 */

export const LEARNER_PROFILE_SELECT_EMPTY = "__none__"

/**
 * Radix Select inside a <form> can fire a spurious onValueChange("") after
 * controlled value updates (reset / selection). Ignore bare "" unless the
 * current value is already empty; use LEARNER_PROFILE_SELECT_EMPTY for clears.
 */
export function onLearnerProfileSelectChange(
  next: string,
  current: string,
  onChange: (value: string) => void,
): void {
  if (next === LEARNER_PROFILE_SELECT_EMPTY) {
    onChange("")
    return
  }
  // Spurious empty from Radix form bubble — do not wipe a real selection
  if (next === "" && current.trim() !== "") {
    return
  }
  onChange(next)
}

export interface LearnerProfileSelectOption {
  /** Stored value (sent to API) */
  value: string
  /** Display label when not using i18n */
  label?: string
  /** Optional key under `learnerProfile.dropdowns.*` */
  labelKey?: string
}

/** Ethnicity — ILR codes, shown A–Z by label */
export const ETHNICITY_OPTIONS: LearnerProfileSelectOption[] = [
  { value: "44", label: "African" },
  { value: "43", label: "Any other Asian background" },
  { value: "46", label: "Any other Black / African / Caribbean background" },
  { value: "98", label: "Any other ethnic group" },
  { value: "38", label: "Any Other Mixed / multiple ethnic background" },
  { value: "34", label: "Any Other White background" },
  { value: "47", label: "Arab" },
  { value: "41", label: "Bangladeshi" },
  { value: "45", label: "Caribbean" },
  { value: "42", label: "Chinese" },
  { value: "31", label: "English / Welsh / Scottish / Northern Irish / British" },
  { value: "33", label: "Gypsy or Irish Traveller" },
  { value: "39", label: "Indian" },
  { value: "32", label: "Irish" },
  { value: "99", label: "Not provided / Refused" },
  { value: "40", label: "Pakistani" },
  { value: "37", label: "White and Asian" },
  { value: "36", label: "White and Black African" },
  { value: "35", label: "White and Black Caribbean" },
]

/**
 * LLDD (Learner Learning Difficulty/Disability).
 * Codes 1–3 are "NO LONGER IN USE" and are intentionally omitted.
 */
export const LLDD_OPTIONS: LearnerProfileSelectOption[] = [
  { value: "15", label: "Asperger's syndrome" },
  { value: "14", label: "Autism spectrum disorder" },
  { value: "6", label: "Disability affecting mobility" },
  { value: "13", label: "Dyscalculia" },
  { value: "12", label: "Dyslexia" },
  { value: "5", label: "Hearing impairment" },
  { value: "9", label: "Mental health difficulty" },
  { value: "10", label: "Moderate learning difficulty" },
  { value: "99", label: "Not provided" },
  { value: "97", label: "Other disability" },
  { value: "96", label: "Other learning difficulty" },
  { value: "95", label: "Other medical condition (for example epilepsy, asthma, diabetes)" },
  { value: "93", label: "Other physical disability" },
  { value: "94", label: "Other specific learning difficulty (e.g. Dyspraxia)" },
  { value: "98", label: "Prefer not to say" },
  { value: "7", label: "Profound complex disabilities" },
  { value: "11", label: "Severe learning difficulty" },
  { value: "8", label: "Social and emotional difficulties" },
  { value: "17", label: "Speech, Language and Communication Needs" },
  { value: "16", label: "Temporary disability after illness (for example post-viral) or accident" },
  { value: "4", label: "Vision impairment" },
]

export const GENDER_OPTIONS = ["Male", "Female", "Non-Binary", "Other"] as const

export const FUNDING_BODY_OPTIONS = ["DfE", "Private", "Other"] as const

/** Learner disability — LLDD list */
export const LEARNER_DISABILITY_OPTIONS: LearnerProfileSelectOption[] = LLDD_OPTIONS

/** Learning difficulties — LLDD list */
export const LEARNING_DIFFICULTY_OPTIONS: LearnerProfileSelectOption[] = LLDD_OPTIONS

export function findLearnerProfileOption(
  options: LearnerProfileSelectOption[],
  value: string | undefined | null,
): LearnerProfileSelectOption | undefined {
  if (!value?.trim()) return undefined
  return options.find((o) => o.value === value)
}
