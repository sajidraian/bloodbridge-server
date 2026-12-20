import { Router } from "express";
import { getDashboardStats, getDonationRequestTrends } from "./stats.controller";
import { verifyToken } from "../../middlewares/auth.middleware";
import { authorizeRoles } from "../../middlewares/role.middleware";

const router = Router();

router.get(
  "/donation-trends",
  verifyToken,
  authorizeRoles("admin"),
  getDonationRequestTrends
);


router.get(
  "/",
  verifyToken,
  authorizeRoles("admin", "volunteer"),
  getDashboardStats
);

export default router;