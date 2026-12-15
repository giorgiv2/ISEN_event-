import { Schema, model, InferSchemaType } from "mongoose";

const associationSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Le nom de l'association est obligatoire."],
      unique: true,
      trim: true,
      maxlength: [100, "Le nom est trop long (100 caractères max)."],
    },
    description: {
      type: String,
      required: [true, "La description est obligatoire."],
      trim: true,
      maxlength: [2000, "La description est trop longue (2000 caractères max)."],
    },
    contact: { type: String, trim: true, maxlength: 150 },
    logo: {
      type: String,
      trim: true,
      validate: {
        validator: (v: string) => !v || /^https?:\/\//i.test(v),
        message: "Le logo doit être une adresse http(s).",
      },
    },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export type IAssociation = InferSchemaType<typeof associationSchema>;
export const Association = model("Association", associationSchema);
