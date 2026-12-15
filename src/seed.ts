import "./config/env";
import bcrypt from "bcrypt";
import mongoose from "mongoose";
import { connectDB } from "./config/db";
import { Association } from "./models/Association";
import { Event } from "./models/Event";
import { Registration } from "./models/Registration";
import { User } from "./models/User";

/** Jeu de données de démonstration. ⚠ Vide les collections ! (développement uniquement) */
async function seed() {
  if (process.env.NODE_ENV === "production") throw new Error("Seed interdit en production.");
  await connectDB();
  await Promise.all([User.deleteMany({}), Association.deleteMany({}), Event.deleteMany({}), Registration.deleteMany({})]);

  const [bde, robotique, musique] = await Association.create([
    { name: "BDE", description: "Le Bureau des Élèves organise la vie de l'école : soirées, week-end d'intégration, goodies.", contact: "bde@isen.fr" },
    { name: "Club Robotique", description: "Conception et programmation de robots, participation à des compétitions.", contact: "robotique@isen.fr" },
    { name: "Club Musique", description: "Répétitions, concerts et scène ouverte pour tous les niveaux.", contact: "musique@isen.fr" },
    { name: "BDS (désactivée)", description: "Association inactive : ne doit pas apparaître côté public.", active: false },
  ]);

  const hash = (p: string) => bcrypt.hash(p, 10);
  const [admin, manager, student] = await User.create([
    { firstName: "Matthieu", lastName: "Admin", email: "admin@isen.fr", password: await hash("Admin123!"), role: "admin" },
    { firstName: "Matteo", lastName: "Manager", email: "manager@isen.fr", password: await hash("Manager123!"), role: "manager", association: bde._id },
    { firstName: "Yannik", lastName: "Étudiante", email: "etudiant@isen.fr", password: await hash("Etudiant123!"), role: "student" },
  ]);

  const inDays = (d: number, h = 18) => {
    const date = new Date();
    date.setDate(date.getDate() + d);
    date.setHours(h, 0, 0, 0);
    return date;
  };
  const events = await Event.create([
    { title: "Soirée de rentrée", description: "La grande soirée de rentrée du BDE !", date: inDays(7, 21), location: "Salle des fêtes", capacity: 150, category: "Soirée", association: bde._id, published: true },
    { title: "Tournoi de jeux vidéo", description: "Tournoi 1v1, lots à gagner.", date: inDays(14), location: "Amphi B", capacity: 2, category: "Sport", association: bde._id, published: true },
    { title: "Atelier : premier robot", description: "Construisez et programmez votre premier robot.", date: inDays(10, 14), location: "FabLab", capacity: 20, category: "Atelier", association: robotique._id, published: true },
    { title: "Scène ouverte", description: "Venez jouer ou écouter.", date: inDays(21, 20), location: "Cafétéria", capacity: 60, category: "Culture", association: musique._id, published: true },
    { title: "Brouillon : conférence IA", description: "Pas encore publié.", date: inDays(30, 10), location: "Amphi A", capacity: 100, category: "Conférence", association: robotique._id, published: false },
  ]);

  // Le tournoi (2 places) est déjà plein : pratique pour tester la règle de capacité.
  await Registration.create([
    { user: student._id, event: events[0]._id },
    { user: admin._id, event: events[1]._id },
    { user: manager._id, event: events[1]._id },
  ]);

  console.log("✔ Données de démonstration créées.\n");
  console.log("  admin@isen.fr     / Admin123!      (admin)");
  console.log("  manager@isen.fr   / Manager123!    (responsable du BDE)");
  console.log("  etudiant@isen.fr  / Etudiant123!   (étudiant)");
}

seed()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
