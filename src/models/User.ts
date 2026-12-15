import { Schema, model, InferSchemaType } from "mongoose";

export const ROLES = ["student", "manager", "admin"] as const;
export type Role = (typeof ROLES)[number];

const userSchema = new Schema(
  {
    firstName: {
      type: String,
      required: [true, "Le prénom est obligatoire."],
      trim: true,
      maxlength: [60, "Le prénom est trop long."],
    },
    lastName: {
      type: String,
      required: [true, "Le nom est obligatoire."],
      trim: true,
      maxlength: [60, "Le nom est trop long."],
    },
    email: {
      type: String,
      required: [true, "L'email est obligatoire."],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Adresse email invalide."],
    },
    // Hash bcrypt. `select: false` : jamais renvoyé sauf demande explicite.
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ROLES, default: "student" },
    // Renseigné uniquement pour un responsable associatif (manager).
    association: { type: Schema.Types.ObjectId, ref: "Association" },
  },
  { timestamps: true }
);

export type IUser = InferSchemaType<typeof userSchema>;
export const User = model("User", userSchema);
