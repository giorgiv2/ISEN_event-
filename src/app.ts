import express from "express";
import path from "path";
import session from "express-session";
import MongoStore from "connect-mongo";
import methodOverride from "method-override";
import helmet from "helmet";
import ejsMate from "ejs-mate";

import { flashMessages, loadUser } from "./middlewares/auth";
import { exposeLocals } from "./middlewares/render";
import { errorHandler, notFound } from "./middlewares/errorHandler";
import publicRoutes from "./routes/public";
import authRoutes from "./routes/auth";
import adminRoutes from "./routes/admin";

const isProd = process.env.NODE_ENV === "production";
if (isProd && !process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET est obligatoire en production.");
}

const app = express();

// Moteur de vues : EJS + layouts (les vues utilisent <% layout('...') %>)
app.engine("ejs", ejsMate);
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "..", "views"));
if (isProd) app.set("trust proxy", 1);

// CSP désactivée : les vues chargent Tailwind (CDN) et des scripts inline.
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.urlencoded({ extended: false })); // pas d'objets imbriqués => pas d'injection NoSQL
app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-secret",
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({
      mongoUrl: process.env.MONGODB_URI as string,
      collectionName: "sessions",
      ttl: 14 * 24 * 60 * 60,
    }),
    cookie: {
      httpOnly: true, // inaccessible au JavaScript du navigateur
      sameSite: "lax", // le cookie n'est pas envoyé sur les POST venant d'un autre site (anti CSRF)
      secure: isProd,
      maxAge: 14 * 24 * 60 * 60 * 1000,
    },
  })
);

// Permet <form method="POST" action="...?_method=PUT|DELETE">
app.use(methodOverride("_method"));

app.use(exposeLocals);
app.use(loadUser);
app.use(flashMessages);

app.use("/admin", adminRoutes); // back-office
app.use("/", authRoutes); //  /login /register /logout
app.use("/", publicRoutes); // front public + espace étudiant

app.use(notFound);
app.use(errorHandler);

export default app;
