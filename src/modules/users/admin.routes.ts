import { Router } from "express";

import {
  getAllUsers,
  updateUserStatus,
  updateUserRole,
} from "./admin.controller";

import { verifyToken } from "../../middlewares/auth.middleware";
import { authorizeRoles } from "../../middlewares/role.middleware";

const router = Router();

router.use(verifyToken, authorizeRoles("admin"));

router.get("/users", getAllUsers);
router.patch("/users/:id/status", updateUserStatus);
router.patch("/users/:id/role", updateUserRole);

export default router;