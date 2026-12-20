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
  getAllDonationRequests,
} from "./donation.controller";

import { verifyToken } from "../../middlewares/auth.middleware";
import { authorizeRoles } from "../../middlewares/role.middleware";

const router = Router();

// Public route
router.get("/", getPendingDonationRequests);

// Staff management route
router.get("/manage/all", verifyToken, authorizeRoles("admin", "volunteer"), getAllDonationRequests);

// Private routes
router.post("/", verifyToken, createDonationRequest);
router.get("/my", verifyToken, getMyDonationRequests);

router.patch("/:id/accept", verifyToken, acceptDonationRequest);
router.patch("/:id/status", verifyToken, updateDonationStatus);

router.patch("/:id", verifyToken, authorizeRoles("admin", "donor"), updateDonationRequest);
router.delete("/:id", verifyToken, authorizeRoles("admin", "donor"), deleteDonationRequest);

router.get("/:id", verifyToken, getDonationById);

export default router;