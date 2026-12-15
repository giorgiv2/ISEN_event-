import type { NextFunction, Request, Response } from "express";
import { User, Role } from "../models/User";
import { AppError } from "../utils/errors";
import { isValidId } from "../utils/http";

export interface SessionUser {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: Role;
  association?: string;
}

/** Charge l'utilisateur connecté (depuis la session) et le rend disponible aux vues. */
export async function loadUser(req: Request, res: Response, next: NextFunction) {
  res.locals.user = null;
  res.locals.currentUser = null; // le layout admin utilise ce nom

  const id = req.session.userId;
  if (isValidId(id)) {
    const u = await User.findById(id).lean();
    if (u) {
      req.user = {
        _id: String(u._id),
        firstName: u.firstName,
        lastName: u.lastName,
        email: u.email,
        role: u.role as Role,
        association: u.association ? String(u.association) : undefined,
      };
      res.locals.user = req.user;
      res.locals.currentUser = req.user;
    } else {
      delete req.session.userId; // compte supprimé entre-temps
    }
  }
  next();
}

/** Messages "flash" : stockés en session, affichés une seule fois. */
export function flashMessages(req: Request, res: Response, next: NextFunction) {
  const flash = req.session.flash;
  res.locals.success = flash?.success;
  res.locals.errors = flash?.errors ?? [];
  delete req.session.flash;
  next();
}

export function setFlash(req: Request, flash: { success?: string; errors?: string[] }) {
  req.session.flash = flash;
}

/** Route réservée aux utilisateurs connectés. */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    if (req.method === "GET") req.session.returnTo = req.originalUrl;
    setFlash(req, { errors: ["Veuillez vous connecter pour accéder à cette page."] });
    return res.redirect("/login");
  }
  next();
}

/** Route réservée à certains rôles (ex : requireRole("admin", "manager")). */
export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) return requireAuth(req, res, next);
    if (!roles.includes(req.user.role)) return next(new AppError(403, "Accès refusé."));
    next();
  };
}

/** Pages de connexion/inscription : inutiles si on est déjà connecté. */
export function redirectIfAuth(req: Request, res: Response, next: NextFunction) {
  if (req.user) return res.redirect("/");
  next();
}
