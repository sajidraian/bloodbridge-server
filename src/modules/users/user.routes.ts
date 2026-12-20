import { Router } from "express";
import {
  getMyProfile,
  updateMyProfile,
  searchDonors,
} from "./user.controller";
import { uploadAvatarToImgBB } from "./avatar.controller";
import { verifyToken } from "../../middlewares/auth.middleware";

const router = Router();

// Public for registration; ImgBB credentials stay on the server.
router.post("/avatar/upload", uploadAvatarToImgBB);
router.get("/search", searchDonors);
router.get("/me", verifyToken, getMyProfile);
router.patch("/me", verifyToken, updateMyProfile);

export default router;
