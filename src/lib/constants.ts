export const CATEGORIES = [
  "Art",
  "Photography",
  "Design",
  "Food",
  "Travel",
  "Fashion",
  "Tech",
  "Nature",
  "Home",
  "Fitness",
] as const;

export type Category = (typeof CATEGORIES)[number];
