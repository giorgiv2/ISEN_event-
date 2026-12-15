import "dotenv/config";

// Fuseau horaire fixe : les dates saisies dans les formulaires (datetime-local)
// et celles affichées par les vues doivent utiliser le même fuseau.
process.env.TZ = process.env.TZ || "Europe/Paris";
