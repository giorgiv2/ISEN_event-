import type { Request, Response } from "express";
import type { Error as MongooseError } from "mongoose";
import { Association } from "../models/Association";
import { Event, EVENT_CATEGORIES } from "../models/Event";
import { Registration } from "../models/Registration";
import { setFlash } from "../middlewares/auth";
import { withRemainingSeats } from "../services/eventService";
import { associationScope, canManageAssociation, eventScope } from "../services/permissions";
import { AppError, toMessages } from "../utils/errors";
import { isValidId, paginate, str } from "../utils/http";

const PER_PAGE = 10;

// ───────────────────────── Helpers ─────────────────────────

/** Charge une association et vérifie que l'utilisateur a le droit de la gérer. */
async function loadManagedAssociation(req: Request) {
  const id = req.params.id;
  const association = isValidId(id) ? await Association.findById(id) : null;
  if (!association) throw new AppError(404, "Association introuvable.");
  if (!canManageAssociation(req.user, association._id)) throw new AppError(403, "Accès refusé.");
  return association;
}

/** Charge un événement et vérifie que l'utilisateur gère l'association organisatrice. */
async function loadManagedEvent(req: Request) {
  const id = req.params.id;
  const event = isValidId(id) ? await Event.findById(id) : null;
  if (!event) throw new AppError(404, "Événement introuvable.");
  if (!canManageAssociation(req.user, event.association)) throw new AppError(403, "Accès refusé.");
  return event;
}

function readAssociationForm(req: Request) {
  return {
    name: str(req.body.name),
    description: str(req.body.description),
    contact: str(req.body.contact),
    logo: str(req.body.logo),
  };
}

function readEventForm(req: Request) {
  return {
    title: str(req.body.title),
    description: str(req.body.description),
    date: str(req.body.date),
    location: str(req.body.location),
    capacity: str(req.body.capacity),
    category: str(req.body.category),
    association: str(req.body.association),
    published: req.body.published === "true",
  };
}

/** Associations que l'utilisateur peut choisir dans le formulaire d'événement. */
function selectableAssociations(req: Request) {
  return Association.find(associationScope(req.user!)).sort({ name: 1 }).lean();
}

/** Valide le formulaire d'événement ; retourne les erreurs et les données prêtes à enregistrer. */
async function buildEventData(req: Request, values: ReturnType<typeof readEventForm>) {
  const errors: string[] = [];
  const user = req.user!;

  // Un responsable ne peut créer/modifier que pour SON association, quoi que dise le formulaire.
  const associationId = user.role === "manager" ? user.association : values.association;
  if (!isValidId(associationId) || !(await Association.exists({ _id: associationId }))) {
    errors.push("L'association organisatrice est invalide.");
  } else if (!canManageAssociation(user, associationId)) {
    throw new AppError(403, "Accès refusé.");
  }

  const skip = new Set<string>(); // champs déjà signalés par un message plus précis
  if (errors.length) skip.add("association");

  const date = new Date(values.date);
  const dateOk = !!values.date && !Number.isNaN(date.getTime());
  if (!dateOk) {
    errors.push("La date est invalide.");
    skip.add("date");
  }

  const capacity = Number(values.capacity);
  const capacityOk = !!values.capacity && Number.isInteger(capacity) && capacity >= 1;
  if (!capacityOk) {
    errors.push("La capacité doit être un nombre entier d'au moins 1.");
    skip.add("capacity");
  }

  const data = {
    title: values.title,
    description: values.description,
    date,
    location: values.location,
    capacity,
    category: ((EVENT_CATEGORIES as readonly string[]).includes(values.category)
      ? values.category
      : "Autre") as (typeof EVENT_CATEGORIES)[number],
    association: associationId,
    published: values.published,
  };

  // Valide tout d'un coup (titre vide + date invalide... => tous les messages ensemble).
  const probe = await new Event({
    ...data,
    date: dateOk ? date : undefined,
    capacity: capacityOk ? capacity : undefined,
  })
    .validate()
    .then(() => null, (err: MongooseError.ValidationError) => err);
  if (probe) {
    for (const [path, e] of Object.entries(probe.errors)) if (!skip.has(path)) errors.push(e.message);
  }

  return { errors, data };
}

async function renderEventForm(
  req: Request,
  res: Response,
  extra: Record<string, unknown> = {},
  status = 200
) {
  res.status(status).render("admin/event-form", {
    categories: EVENT_CATEGORIES,
    associations: await selectableAssociations(req),
    ...extra,
  });
}

// ───────────────────────── Tableau de bord ─────────────────────────

export async function dashboard(req: Request, res: Response) {
  const user = req.user!;
  const events = await Event.find(eventScope(user)).select("_id").lean();
  const [associations, registrations] = await Promise.all([
    Association.countDocuments(associationScope(user)),
    Registration.countDocuments({ event: { $in: events.map((e) => e._id) } }),
  ]);
  res.render("admin/dashboard", {
    title: "Tableau de bord",
    stats: { associations, events: events.length, registrations },
  });
}

// ───────────────────────── Associations ─────────────────────────

export async function listAssociations(req: Request, res: Response) {
  const associations = await Association.find(associationScope(req.user!)).sort({ name: 1 }).lean();
  res.render("admin/associations", { title: "Associations", associations });
}

export function newAssociationForm(_req: Request, res: Response) {
  res.render("admin/association-form", { title: "Nouvelle association" });
}

export async function createAssociation(req: Request, res: Response) {
  const values = readAssociationForm(req);
  try {
    await Association.create(values);
    setFlash(req, { success: "Association créée." });
    return res.redirect("/admin/associations");
  } catch (err) {
    const errors = toMessages(err);
    if (!errors) throw err;
    res.status(400).render("admin/association-form", { title: "Nouvelle association", values, errors });
  }
}

export async function editAssociationForm(req: Request, res: Response) {
  const association = await loadManagedAssociation(req);
  res.render("admin/association-form", { title: "Modifier l'association", association: association.toObject() });
}

export async function updateAssociation(req: Request, res: Response) {
  const association = await loadManagedAssociation(req);
  const values = readAssociationForm(req);
  association.set(values); // `active` n'est volontairement pas modifiable ici
  try {
    await association.save();
    setFlash(req, { success: "Association mise à jour." });
    res.redirect("/admin/associations");
  } catch (err) {
    const errors = toMessages(err);
    if (!errors) throw err;
    res.status(400).render("admin/association-form", {
      title: "Modifier l'association",
      association: { ...association.toObject(), ...values },
      errors,
    });
  }
}

/** Activer / désactiver une association (admin uniquement, voir routes). */
export async function toggleAssociation(req: Request, res: Response) {
  const association = await loadManagedAssociation(req);
  association.active = !association.active;
  await association.save();
  setFlash(req, { success: association.active ? "Association activée." : "Association désactivée." });
  res.redirect("/admin/associations");
}

// ───────────────────────── Événements ─────────────────────────

export async function listEvents(req: Request, res: Response) {
  const filter = eventScope(req.user!);
  const total = await Event.countDocuments(filter);
  const { skip, limit, pagination } = paginate(req.query.page, PER_PAGE, total);
  const events = await Event.find(filter)
    .sort({ date: -1 })
    .skip(skip)
    .limit(limit)
    .populate("association", "name")
    .lean();
  res.render("admin/events", { title: "Événements", events: await withRemainingSeats(events), pagination });
}

export async function newEventForm(req: Request, res: Response) {
  const user = req.user!;
  await renderEventForm(req, res, {
    title: "Nouvel événement",
    values: user.role === "manager" ? { association: user.association } : {},
  });
}

export async function createEvent(req: Request, res: Response) {
  const values = readEventForm(req);
  const { errors, data } = await buildEventData(req, values);
  if (errors.length === 0) {
    try {
      await Event.create(data);
      setFlash(req, { success: "Événement créé." });
      return res.redirect("/admin/events");
    } catch (err) {
      const messages = toMessages(err);
      if (!messages) throw err;
      errors.push(...messages);
    }
  }
  await renderEventForm(req, res, { title: "Nouvel événement", values, errors }, 400);
}

export async function editEventForm(req: Request, res: Response) {
  const event = await loadManagedEvent(req);
  await renderEventForm(req, res, { title: "Modifier l'événement", event: event.toObject() });
}

export async function updateEvent(req: Request, res: Response) {
  const event = await loadManagedEvent(req);
  const values = readEventForm(req);
  const { errors, data } = await buildEventData(req, values);

  // Règle métier : on ne peut pas réduire la capacité sous le nombre d'inscrits.
  if (Number.isInteger(data.capacity)) {
    const registered = await Registration.countDocuments({ event: event._id });
    if (data.capacity < registered) {
      errors.push(`La capacité ne peut pas être inférieure au nombre d'inscrits (${registered}).`);
    }
  }

  if (errors.length === 0) {
    try {
      event.set(data);
      await event.save();
      setFlash(req, { success: "Événement mis à jour." });
      return res.redirect("/admin/events");
    } catch (err) {
      const messages = toMessages(err);
      if (!messages) throw err;
      errors.push(...messages);
    }
  }
  await renderEventForm(
    req,
    res,
    { title: "Modifier l'événement", event: { ...event.toObject(), ...values, _id: event._id }, errors },
    400
  );
}

export async function togglePublish(req: Request, res: Response) {
  const event = await loadManagedEvent(req);
  event.published = !event.published;
  await event.save();
  setFlash(req, { success: event.published ? "Événement publié." : "Événement dépublié." });
  res.redirect("/admin/events");
}

export async function deleteEvent(req: Request, res: Response) {
  const event = await loadManagedEvent(req);
  await Registration.deleteMany({ event: event._id }); // pas d'inscriptions orphelines
  await event.deleteOne();
  setFlash(req, { success: "Événement supprimé." });
  res.redirect("/admin/events");
}

export async function eventRegistrations(req: Request, res: Response) {
  const event = await loadManagedEvent(req);
  const registrations = (
    await Registration.find({ event: event._id })
      .populate("user", "firstName lastName email")
      .sort({ createdAt: 1 })
      .lean()
  ).filter((r) => r.user);
  res.render("admin/event-registrations", {
    title: "Inscrits",
    event: event.toObject(),
    registrations,
  });
}
