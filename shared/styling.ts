export const fitcheckOccasions = [
  "college",
  "office",
  "interview",
  "casual",
  "wedding",
  "ceremony",
  "party",
  "birthday",
  "date",
  "festival",
  "vacation",
  "formal",
  "funeral",
  "other",
] as const;

export type FitcheckOccasion = (typeof fitcheckOccasions)[number];
