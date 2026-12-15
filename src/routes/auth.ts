import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { redirectIfAuth, requireAuth } from "../middlewares/auth";
import * as auth from "../controllers/authController";

const router = Router();

// Limite les tentatives (anti force brute) sur les formulaires sensibles.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: "Trop de tentatives. Réessayez dans quelques minutes.",
});

router.get("/register", redirectIfAuth, auth.showRegister);
router.post("/register", redirectIfAuth, limiter, auth.register);
router.get("/login", redirectIfAuth, auth.showLogin);
router.post("/login", redirectIfAuth, limiter, auth.login);
router.post("/logout", requireAuth, auth.logout);

export default router;
