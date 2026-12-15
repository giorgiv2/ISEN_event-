import type { NextFunction, Request, Response } from "express";

/**
 * Les vues (ejs-mate) lisent leurs données via `locals.xxx` (ex : `locals.user`,
 * `locals.errors`, `locals.title`). Avec ejs-mate, cet objet `locals` est vide par défaut :
 * on y recopie donc `res.locals` + les données passées à `res.render(...)`.
 * Les variables restent aussi accessibles directement (`events`, `event`...).
 */
export function exposeLocals(_req: Request, res: Response, next: NextFunction) {
  const render = res.render.bind(res) as (view: string, options?: object, cb?: unknown) => void;
  res.render = ((view: string, options: object | ((...a: unknown[]) => void) = {}, cb?: unknown) => {
    if (typeof options === "function") return render(view, { locals: { ...res.locals } }, options);
    const data = { ...res.locals, ...options };
    return render(view, { ...data, locals: data }, cb);
  }) as Response["render"];
  next();
}
