import { Router } from "express";

import {
  createDonationRequest,
  getMyDonationRequests,
  getPendingDonationRequests,
  getDonationById,
  updateDonationRequest,
  deleteDonationRequest,
  acceptDonationRequest,
  updateDonationStatus,
} from "./donation.controller";

import { verifyToken } from "../../middlewares/auth.middleware";

const router = Router();

// Public route
router.get("/", getPendingDonationRequests);

// Private routes
router.post("/", verifyToken, createDonationRequest);
router.get("/my", verifyToken, getMyDonationRequests);

router.patch("/:id/accept", verifyToken, acceptDonationRequest);
router.patch("/:id/status", verifyToken, updateDonationStatus);

router.patch("/:id", verifyToken, updateDonationRequest);
router.delete("/:id", verifyToken, deleteDonationRequest);

router.get("/:id", verifyToken, getDonationById);

export default router;