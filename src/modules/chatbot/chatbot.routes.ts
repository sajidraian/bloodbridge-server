import { Router } from "express";
import { askDonationAssistant } from "./chatbot.controller";
const router = Router();
router.post("/", askDonationAssistant);
export default router;
