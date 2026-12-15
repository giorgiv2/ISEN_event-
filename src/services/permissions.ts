import type { SessionUser } from "../middlewares/auth";

/** Un admin gère tout ; un responsable ne gère que SON association. */
export function canManageAssociation(user: SessionUser | undefined, associationId: unknown): boolean {
  if (!user) return false;
  if (user.role === "admin") return true;
  return (
    user.role === "manager" &&
    !!user.association &&
    String(associationId) === user.association
  );
}

/** Filtre Mongoose limitant les associations visibles dans le back-office. */
export function associationScope(user: SessionUser) {
  return user.role === "admin" ? {} : { _id: user.association ?? null };
}

/** Filtre Mongoose limitant les événements visibles dans le back-office. */
export function eventScope(user: SessionUser) {
  return user.role === "admin" ? {} : { association: user.association ?? null };
}
