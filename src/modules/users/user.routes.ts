import { Router } from "express";
import {
  getMyProfile,
  updateMyProfile,\n  searchDonors,
} from "./user.controller";
import { verifyToken } from "../../middlewares/auth.middleware";

const router = Router();

router.get("/search", searchDonors);\nrouter.get("/me", verifyToken, getMyProfile);
router.patch("/me", verifyToken, updateMyProfile);

export default router;