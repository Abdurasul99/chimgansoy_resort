/** Адреса зимних активностей. Отдельным файлом: его читает шапка, а тянуть в неё все тексты незачем. */
export const activitySlugs = ["buggy", "snezhok", "sanki"] as const;
export type ActivitySlug = (typeof activitySlugs)[number];
