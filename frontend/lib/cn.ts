/** Joins class names and skips false/undefined ones. */
export const cn = (...classes: (string | false | undefined)[]) => classes.filter(Boolean).join(" ");
