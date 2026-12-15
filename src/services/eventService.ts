import { Types } from "mongoose";
import { Association } from "../models/Association";
import { Event } from "../models/Event";
import { Registration } from "../models/Registration";
import { AppError } from "../utils/errors";

/** Ajoute `remainingSeats` (places restantes) à chaque événement. */
export async function withRemainingSeats<T extends { _id: Types.ObjectId; capacity: number }>(
  events: T[]
): Promise<(T & { remainingSeats: number })[]> {
  if (events.length === 0) return [];
  const counts = await Registration.aggregate<{ _id: Types.ObjectId; count: number }>([
    { $match: { event: { $in: events.map((e) => e._id) } } },
    { $group: { _id: "$event", count: { $sum: 1 } } },
  ]);
  const byEvent = new Map(counts.map((c) => [String(c._id), c.count]));
  return events.map((e) => ({
    ...e,
    remainingSeats: Math.max(0, e.capacity - (byEvent.get(String(e._id)) ?? 0)),
  }));
}

export async function activeAssociationIds() {
  return Association.find({ active: true }).distinct("_id");
}

/**
 * Inscription d'un utilisateur à un événement, avec les règles métier :
 * événement publié + association active + non passé + pas de doublon + places disponibles.
 */
export async function registerToEvent(userId: string, eventId: string) {
  const event = await Event.findById(eventId).populate<{ association: { active: boolean } }>(
    "association",
    "active"
  );
  if (!event || !event.published || !event.association?.active) {
    throw new AppError(404, "Cet événement n'est pas disponible.");
  }
  if (event.date.getTime() < Date.now()) {
    throw new AppError(400, "Cet événement est déjà passé.");
  }
  if (await Registration.exists({ user: userId, event: eventId })) {
    throw new AppError(400, "Vous êtes déjà inscrit(e) à cet événement.");
  }
  if ((await Registration.countDocuments({ event: eventId })) >= event.capacity) {
    throw new AppError(400, "Cet événement est complet.");
  }

  let registration;
  try {
    registration = await Registration.create({ user: userId, event: eventId });
  } catch (err) {
    // L'index unique {user, event} protège aussi contre un double clic simultané.
    if ((err as { code?: number }).code === 11000) {
      throw new AppError(400, "Vous êtes déjà inscrit(e) à cet événement.");
    }
    throw err;
  }

  // Contrôle a posteriori : protège la capacité si deux inscriptions arrivent en même temps.
  if ((await Registration.countDocuments({ event: eventId })) > event.capacity) {
    await registration.deleteOne();
    throw new AppError(400, "Cet événement est complet.");
  }
  return registration;
}
