import { Schema, model, InferSchemaType } from "mongoose";

export const EVENT_CATEGORIES = [
  "Soirée",
  "Sport",
  "Culture",
  "Conférence",
  "Atelier",
  "Autre",
] as const;

const eventSchema = new Schema(
  {
    title: {
      type: String,
      required: [true, "Le titre est obligatoire."],
      trim: true,
      maxlength: [120, "Le titre est trop long (120 caractères max)."],
    },
    description: {
      type: String,
      required: [true, "La description est obligatoire."],
      trim: true,
      maxlength: [4000, "La description est trop longue."],
    },
    date: { type: Date, required: [true, "La date est obligatoire."] },
    location: {
      type: String,
      required: [true, "Le lieu est obligatoire."],
      trim: true,
      maxlength: 150,
    },
    capacity: {
      type: Number,
      required: [true, "La capacité est obligatoire."],
      min: [1, "La capacité doit être d'au moins 1 place."],
      validate: {
        validator: Number.isInteger,
        message: "La capacité doit être un nombre entier.",
      },
    },
    category: {
      type: String,
      enum: { values: EVENT_CATEGORIES, message: "Catégorie invalide." },
      default: "Autre",
    },
    association: {
      type: Schema.Types.ObjectId,
      ref: "Association",
      required: [true, "L'association organisatrice est obligatoire."],
      index: true,
    },
    published: { type: Boolean, default: false },
  },
  { timestamps: true }
);

eventSchema.index({ published: 1, date: 1 });

export type IEvent = InferSchemaType<typeof eventSchema>;
export const Event = model("Event", eventSchema);
