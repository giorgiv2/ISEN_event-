import { Router } from "express";
import { requireAuth } from "../middlewares/auth";
import * as pub from "../controllers/publicController";
import * as reg from "../controllers/registrationController";

const router = Router();

// Consultation (accessible sans compte)
router.get("/", pub.home);
router.get("/associations", pub.listAssociations);
router.get("/associations/:id", pub.associationDetail);
router.get("/events", pub.listEvents);
router.get("/events/:id", pub.eventDetail);

// Espace étudiant (connexion requise)
router.post("/events/:id/register", requireAuth, reg.registerForEvent);
router.post("/events/:id/unregister", requireAuth, reg.unregisterFromEvent);
router.get("/my-registrations", requireAuth, reg.myRegistrations);

export default router;
