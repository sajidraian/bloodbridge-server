import { Router } from "express";
import { getDashboardStats } from "./stats.controller";
import { verifyToken } from "../../middlewares/auth.middleware";
import { authorizeRoles } from "../../middlewares/role.middleware";

const router = Router();

router.get(
  "/",
  verifyToken,
  authorizeRoles("admin", "volunteer"),
  getDashboardStats
);

export default router;