import mongoose, { Document, Schema } from "mongoose";

export type DonationStatus =
  | "pending"
  | "inprogress"
  | "done"
  | "canceled";

export interface IDonation extends Document {
  requester: mongoose.Types.ObjectId;
  requesterName: string;
  requesterEmail: string;

  recipientName: string;
  recipientDistrict: string;
  recipientUpazila: string;
  hospitalName: string;
  fullAddress: string;

  bloodGroup: string;
  donationDate: Date;
  donationTime: string;
  requestMessage?: string;

  status: DonationStatus;

  donor?: mongoose.Types.ObjectId;
  donorName?: string;
  donorEmail?: string;

  createdAt: Date;
  updatedAt: Date;
}

const donationSchema = new Schema<IDonation>(
  {
    requester: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    requesterName: {
      type: String,
      required: true,
      trim: true,
    },
    requesterEmail: {
      type: String,
      required: true,
      lowercase: true,
    },
    recipientName: {
      type: String,
      required: true,
      trim: true,
    },
    recipientDistrict: {
      type: String,
      required: true,
    },
    recipientUpazila: {
      type: String,
      required: true,
    },
    hospitalName: {
      type: String,
      required: true,
    },
    fullAddress: {
      type: String,
      required: true,
    },
    bloodGroup: {
      type: String,
      enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
      required: true,
    },
    donationDate: {
      type: Date,
      required: true,
    },
    donationTime: {
      type: String,
      required: true,
    },
    requestMessage: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["pending", "inprogress", "done", "canceled"],
      default: "pending",
    },
    donor: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    donorName: String,
    donorEmail: String,
  },
  { timestamps: true }
);

const Donation = mongoose.model<IDonation>(
  "Donation",
  donationSchema
);

export default Donation;