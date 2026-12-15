import { Router } from "express";
import { requireRole } from "../middlewares/auth";
import * as admin from "../controllers/adminController";

const router = Router();

// Tout le back-office : administrateurs et responsables d'association uniquement.
// (Le contrôle "cette association/cet événement est-il à moi ?" est fait dans les contrôleurs.)
router.use(requireRole("admin", "manager"));

router.get("/", admin.dashboard);

// Associations
router.get("/associations", admin.listAssociations);
router.get("/associations/new", requireRole("admin"), admin.newAssociationForm);
router.post("/associations", requireRole("admin"), admin.createAssociation);
router.get("/associations/:id/edit", admin.editAssociationForm);
router.put("/associations/:id", admin.updateAssociation);
router.post("/associations/:id/toggle", requireRole("admin"), admin.toggleAssociation);

// Événements
router.get("/events", admin.listEvents);
router.get("/events/new", admin.newEventForm);
router.post("/events", admin.createEvent);
router.get("/events/:id/edit", admin.editEventForm);
router.put("/events/:id", admin.updateEvent);
router.delete("/events/:id", admin.deleteEvent);
router.post("/events/:id/publish", admin.togglePublish);
router.get("/events/:id/registrations", admin.eventRegistrations);

export default router;
