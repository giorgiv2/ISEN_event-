import { Types } from "mongoose";

/** Force une valeur de formulaire/query en chaîne (bloque l'injection d'objets NoSQL). */
export function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function isValidId(id: unknown): id is string {
  return typeof id === "string" && Types.ObjectId.isValid(id);
}

export function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function paginate(page: unknown, perPage: number, total: number, baseQuery = "") {
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(parseInt(str(page), 10) || 1, 1), totalPages);
  return {
    skip: (current - 1) * perPage,
    limit: perPage,
    pagination: { page: current, totalPages, baseQuery },
  };
}

/** Redirection interne uniquement (évite les "open redirect"). */
export function safeRedirectPath(target: unknown, fallback = "/"): string {
  return typeof target === "string" && target.startsWith("/") && !target.startsWith("//")
    ? target
    : fallback;
}
