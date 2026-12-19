import { Router } from "express";
import { verifyToken } from "../../middlewares/auth.middleware";
import {
  createFundingSession,
  getFundingHistory,
  getMyFunding,
  fundingSuccess,
  fundingFailure,
  fundingIpn,
} from "./funding.controller";

const router = Router();

router.get("/", verifyToken, getFundingHistory);
router.get("/mine", verifyToken, getMyFunding);
router.post("/checkout", verifyToken, createFundingSession);
router.post("/success", fundingSuccess);
router.post("/fail", fundingFailure);
router.post("/cancel", fundingFailure);
router.post("/ipn", fundingIpn);

export default router;
