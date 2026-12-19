import { Router } from "express";
import { askDonationAssistant, getChatbotStatus } from "./chatbot.controller";

const router = Router();

router.get("/status", getChatbotStatus);
router.post("/", askDonationAssistant);

export default router;
