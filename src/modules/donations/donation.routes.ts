import { Router } from "express";

import {
  createDonationRequest,
  getMyDonationRequests,
  getPendingDonationRequests,
  getDonationById,
} from "./donation.controller";

import { verifyToken } from "../../middlewares/auth.middleware";

const router = Router();

// Public route
router.get("/", getPendingDonationRequests);

// Private routes
router.post("/", verifyToken, createDonationRequest);
router.get("/my", verifyToken, getMyDonationRequests);
router.get("/:id", verifyToken, getDonationById);

export default router;