import { Router } from "express";
import { verifyToken } from "../../middlewares/auth.middleware";
import {
  createFundingSession,
  getFundingHistory,
  getMyFunding,
  verifyStripeSuccess,
  fundingFailure,
} from "./funding.controller";

const router = Router();

router.get("/", verifyToken, getFundingHistory);
router.get("/mine", verifyToken, getMyFunding);
router.post("/checkout", verifyToken, createFundingSession);
router.get("/success", verifyStripeSuccess);
router.get("/cancel", fundingFailure);

export default router;
