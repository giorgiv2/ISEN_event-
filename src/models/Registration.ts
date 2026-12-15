import { Schema, model, InferSchemaType } from "mongoose";

const registrationSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    event: { type: Schema.Types.ObjectId, ref: "Event", required: true, index: true },
    // Une annulation supprime l'inscription ; le statut sert à d'éventuelles évolutions.
    status: { type: String, enum: ["confirmed"], default: "confirmed" },
  },
  { timestamps: true } // createdAt = date d'inscription
);

// Règle métier : un utilisateur ne peut pas s'inscrire deux fois au même événement.
registrationSchema.index({ user: 1, event: 1 }, { unique: true });

export type IRegistration = InferSchemaType<typeof registrationSchema>;
export const Registration = model("Registration", registrationSchema);
