import mongoose, { Schema } from "mongoose";

export interface IFunding extends mongoose.Document {
  user: mongoose.Types.ObjectId;
  userName: string;
  userEmail: string;
  amount: number;
  currency: string;
  paymentStatus: "pending" | "paid" | "failed";
  paymentGateway: "sslcommerz" | "stripe";
  transactionId?: string;
  paymentSessionId?: string;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const fundingSchema = new Schema<IFunding>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    userName: {
      type: String,
      required: true,
      trim: true,
    },

    userEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },

    amount: {
      type: Number,
      required: true,
      min: [1, "Funding amount must be at least 1"],
    },

    currency: {
      type: String,
      default: "BDT",
      uppercase: true,
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed"],
      default: "pending",
    },

    paymentGateway: {
      type: String,
      enum: ["sslcommerz", "stripe"],
      required: true,
    },

    transactionId: {
      type: String,
      unique: true,
      sparse: true,
    },

    paymentSessionId: {
      type: String,
    },

    paidAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

const Funding =
  mongoose.models.Funding ||
  mongoose.model<IFunding>("Funding", fundingSchema);

export default Funding;