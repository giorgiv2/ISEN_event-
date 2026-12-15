import type { Request, Response } from "express";
import bcrypt from "bcrypt";
import { User } from "../models/User";
import { setFlash } from "../middlewares/auth";
import { safeRedirectPath, str } from "../utils/http";
import { toMessages } from "../utils/errors";

const BCRYPT_ROUNDS = 12;

/** Nouvelle session (anti "session fixation") puis connexion de l'utilisateur. */
function startSession(req: Request, userId: string): Promise<void> {
  const returnTo = req.session.returnTo;
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      req.session.userId = userId;
      if (returnTo) req.session.returnTo = returnTo;
      resolve();
    });
  });
}

export function showRegister(_req: Request, res: Response) {
  res.render("auth/register", { title: "Inscription" });
}

export async function register(req: Request, res: Response) {
  const firstName = str(req.body.firstName);
  const lastName = str(req.body.lastName);
  const email = str(req.body.email).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";
  const confirmPassword = typeof req.body.confirmPassword === "string" ? req.body.confirmPassword : "";

  const errors: string[] = [];
  if (password.length < 8) errors.push("Le mot de passe doit contenir au moins 8 caractères.");
  if (password.length > 72) errors.push("Le mot de passe est trop long (72 caractères max).");
  if (password !== confirmPassword) errors.push("Les mots de passe ne correspondent pas.");
  if (errors.length === 0 && (await User.exists({ email }))) {
    errors.push("Un compte existe déjà avec cet email.");
  }

  if (errors.length === 0) {
    try {
      // Le rôle n'est JAMAIS lu depuis le formulaire : toute inscription = étudiant.
      const user = await User.create({
        firstName,
        lastName,
        email,
        password: await bcrypt.hash(password, BCRYPT_ROUNDS),
        role: "student",
      });
      await startSession(req, String(user._id));
      setFlash(req, { success: `Bienvenue ${user.firstName} ! Votre compte a été créé.` });
      return res.redirect("/");
    } catch (err) {
      const messages = toMessages(err);
      if (!messages) throw err;
      errors.push(...messages);
    }
  }
  res.status(400).render("auth/register", { title: "Inscription", errors });
}

export function showLogin(_req: Request, res: Response) {
  res.render("auth/login", { title: "Connexion" });
}

export async function login(req: Request, res: Response) {
  const email = str(req.body.email).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";

  const user = await User.findOne({ email }).select("+password");
  // Même message si l'email ou le mot de passe est faux : on ne révèle pas quels comptes existent.
  const ok = user ? await bcrypt.compare(password, user.password) : await bcrypt.compare(password, DUMMY_HASH);

  if (!user || !ok) {
    return res
      .status(401)
      .render("auth/login", { title: "Connexion", errors: ["Email ou mot de passe incorrect."] });
  }

  const returnTo = safeRedirectPath(req.session.returnTo, "/");
  await startSession(req, String(user._id));
  delete req.session.returnTo;
  setFlash(req, { success: `Content de vous revoir, ${user.firstName} !` });
  res.redirect(returnTo);
}

export function logout(req: Request, res: Response) {
  req.session.destroy(() => {
    res.clearCookie("connect.sid");
    res.redirect("/");
  });
}

// Hash factice : garde un temps de réponse comparable quand l'email n'existe pas.
const DUMMY_HASH = bcrypt.hashSync("dummy-password", BCRYPT_ROUNDS);
