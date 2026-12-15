import type { Request, Response } from "express";
import { Association } from "../models/Association";
import { Event, EVENT_CATEGORIES } from "../models/Event";
import { Registration } from "../models/Registration";
import { activeAssociationIds, withRemainingSeats } from "../services/eventService";
import { AppError } from "../utils/errors";
import { escapeRegex, isValidId, paginate, str } from "../utils/http";

const PER_PAGE = 9;

export async function home(_req: Request, res: Response) {
  const activeIds = await activeAssociationIds();
  const [events, associations] = await Promise.all([
    Event.find({ published: true, association: { $in: activeIds }, date: { $gte: new Date() } })
      .sort({ date: 1 })
      .limit(6)
      .populate("association", "name")
      .lean(),
    Association.find({ active: true }).sort({ name: 1 }).limit(6).lean(),
  ]);
  res.render("public/home", {
    title: "Accueil",
    upcomingEvents: await withRemainingSeats(events),
    associations,
  });
}

export async function listAssociations(req: Request, res: Response) {
  const filter = { active: true };
  const total = await Association.countDocuments(filter);
  const { skip, limit, pagination } = paginate(req.query.page, PER_PAGE, total);
  const associations = await Association.find(filter).sort({ name: 1 }).skip(skip).limit(limit).lean();
  res.render("public/associations", { title: "Associations", associations, pagination });
}

export async function associationDetail(req: Request, res: Response) {
  const id = req.params.id;
  const association = isValidId(id) ? await Association.findOne({ _id: id, active: true }).lean() : null;
  if (!association) throw new AppError(404, "Association introuvable.");

  const events = await Event.find({ association: association._id, published: true, date: { $gte: new Date() } })
    .sort({ date: 1 })
    .populate("association", "name")
    .lean();
  res.render("public/association-detail", {
    title: association.name,
    association,
    events: await withRemainingSeats(events),
  });
}

export async function listEvents(req: Request, res: Response) {
  const q = str(req.query.q);
  const category = str(req.query.category);
  const association = str(req.query.association);

  const activeIds = await activeAssociationIds();
  const filter: Record<string, unknown> = {
    published: true,
    date: { $gte: new Date() },
    association: { $in: activeIds },
  };
  if (q) {
    const rx = new RegExp(escapeRegex(q), "i");
    filter.$or = [{ title: rx }, { description: rx }, { location: rx }];
  }
  if ((EVENT_CATEGORIES as readonly string[]).includes(category)) filter.category = category;
  if (isValidId(association)) {
    filter.association = { $in: activeIds.filter((id) => String(id) === association) };
  }

  // Les filtres sont conservés dans les liens de pagination.
  const baseQuery = new URLSearchParams(
    Object.entries({ q, category, association }).filter(([, v]) => v) as [string, string][]
  ).toString();

  const total = await Event.countDocuments(filter);
  const { skip, limit, pagination } = paginate(req.query.page, PER_PAGE, total, baseQuery);
  const [events, associations] = await Promise.all([
    Event.find(filter).sort({ date: 1 }).skip(skip).limit(limit).populate("association", "name").lean(),
    Association.find({ active: true }).sort({ name: 1 }).lean(),
  ]);

  res.render("public/events", {
    title: "Événements",
    events: await withRemainingSeats(events),
    associations,
    categories: EVENT_CATEGORIES,
    filters: { q, category, association },
    pagination,
  });
}

export async function eventDetail(req: Request, res: Response) {
  const id = req.params.id;
  const event = isValidId(id)
    ? await Event.findOne({ _id: id, published: true }).populate("association", "name active").lean()
    : null;
  const assoc = event?.association as unknown as { active?: boolean } | undefined;
  if (!event || !assoc?.active) throw new AppError(404, "Événement introuvable.");

  const [withSeats] = await withRemainingSeats([event]);
  const isRegistered = req.user ? !!(await Registration.exists({ user: req.user._id, event: event._id })) : false;
  res.render("public/event-detail", { title: event.title, event: withSeats, isRegistered });
}
