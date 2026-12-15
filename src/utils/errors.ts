import { Error as MongooseError } from "mongoose";

/** Erreur "métier" : porte un code HTTP et un message affichable à l'utilisateur. */
export class AppError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

/**
 * Transforme une erreur (validation Mongoose, doublon, AppError) en liste de
 * messages lisibles. Retourne null si l'erreur n'est pas "affichable" (=> 500).
 */
export function toMessages(err: unknown): string[] | null {
  if (err instanceof AppError) return [err.message];
  if (err instanceof MongooseError.ValidationError) {
    return Object.values(err.errors).map((e) => e.message);
  }
  if (err instanceof MongooseError.CastError) return ["Une valeur est invalide."];
  if (typeof err === "object" && err !== null && (err as { code?: number }).code === 11000) {
    const keys = Object.keys((err as { keyPattern?: object }).keyPattern ?? {});
    if (keys.includes("name")) return ["Une association porte déjà ce nom."];
    if (keys.includes("email")) return ["Un compte existe déjà avec cet email."];
    return ["Cette valeur existe déjà."];
  }
  return null;
}
