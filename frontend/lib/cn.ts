import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** Joins class names and resolves conflicting Tailwind classes. */
export const cn = (...classes: ClassValue[]) =>
  twMerge(clsx(...classes));