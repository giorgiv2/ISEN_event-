import type { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/errors";

export function notFound(_req: Request, _res: Response, next: NextFunction) {
  next(new AppError(404, "Page introuvable."));
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const status = err instanceof AppError ? err.status : 500;
  if (status === 500) console.error(err);

  res.status(status);
  if (status === 403) return res.render("errors/403");
  if (status === 404) return res.render("errors/404");
  return res.render("errors/500");
}
