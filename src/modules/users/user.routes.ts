import { Router } from "express";
import {
  getMyProfile,
  updateMyProfile,
  searchDonors,
} from "./user.controller";
import { verifyToken } from "../../middlewares/auth.middleware";

const router = Router();

router.get("/search", searchDonors);
router.get("/me", verifyToken, getMyProfile);
router.patch("/me", verifyToken, updateMyProfile);

export default router;