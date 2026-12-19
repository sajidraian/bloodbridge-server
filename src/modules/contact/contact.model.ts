import mongoose, { Schema } from "mongoose";
const contactSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 160 },
  subject: { type: String, required: true, trim: true, maxlength: 150 },
  message: { type: String, required: true, trim: true, maxlength: 3000 },
  status: { type: String, enum: ["new", "read", "resolved"], default: "new" }
}, { timestamps: true });
const ContactMessage = mongoose.models.ContactMessage || mongoose.model("ContactMessage", contactSchema);
export default ContactMessage;
