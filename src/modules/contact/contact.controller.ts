import { Request, Response } from "express";
import ContactMessage from "./contact.model";
export const createContactMessage = async (req: Request, res: Response) => {
  try {
    const { name, email, subject, message } = req.body;
    if (![name, email, subject, message].every(value => typeof value === "string" && value.trim())) {
      return res.status(400).json({ success: false, message: "Please complete all contact form fields." });
    }
    if (name.length > 100 || email.length > 160 || subject.length > 150 || message.length > 3000 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, message: "Please check the form fields and try again." });
    }
    await ContactMessage.create({ name, email, subject, message });
    return res.status(201).json({ success: true, message: "Your message has been received. Thank you for contacting BloodBridge." });
  } catch (error) {
    console.error("Contact form error:", error);
    return res.status(500).json({ success: false, message: "Unable to send your message right now." });
  }
};
