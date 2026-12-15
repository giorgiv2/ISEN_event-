import type { Request, Response } from "express";
import { Registration } from "../models/Registration";
import { setFlash } from "../middlewares/auth";
import { registerToEvent } from "../services/eventService";
import { AppError, toMessages } from "../utils/errors";
import { isValidId } from "../utils/http";

export async function registerForEvent(req: Request, res: Response) {
  const id = req.params.id;
  if (!isValidId(id)) throw new AppError(404, "Événement introuvable.");
  try {
    await registerToEvent(req.user!._id, id);
    setFlash(req, { success: "Votre inscription est confirmée." });
  } catch (err) {
    // 404 (événement indisponible) => vraie page 404 ; autres règles métier => message.
    if (err instanceof AppError && err.status === 404) throw err;
    const messages = toMessages(err);
    if (!messages) throw err;
    setFlash(req, { errors: messages });
  }
  res.redirect(`/events/${id}`);
}

export async function unregisterFromEvent(req: Request, res: Response) {
  const id = req.params.id;
  if (!isValidId(id)) throw new AppError(404, "Événement introuvable.");

  const result = await Registration.deleteOne({ user: req.user!._id, event: id });
  setFlash(
    req,
    result.deletedCount
      ? { success: "Votre inscription a été annulée." }
      : { errors: ["Vous n'étiez pas inscrit(e) à cet événement."] }
  );

  // Retour à la page d'où vient la demande (fiche événement ou "Mes inscriptions").
  let back = `/events/${id}`;
  try {
    const ref = req.get("referer");
    if (ref && new URL(ref).pathname === "/my-registrations") back = "/my-registrations";
  } catch {
    /* referer invalide : on garde la valeur par défaut */
  }
  res.redirect(back);
}

export async function myRegistrations(req: Request, res: Response) {
  const registrations = (
    await Registration.find({ user: req.user!._id }).populate("event", "title date location").lean()
  )
    .filter((r) => r.event) // événement supprimé entre-temps
    .sort(
      (a, b) =>
        new Date((a.event as unknown as { date: Date }).date).getTime() -
        new Date((b.event as unknown as { date: Date }).date).getTime()
    );
  res.render("public/my-registrations", { title: "Mes inscriptions", registrations });
}
