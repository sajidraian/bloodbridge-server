import { RequestHandler, Router } from "express";
import { askDonationAssistant, getChatbotStatus } from "./chatbot.controller";

const router = Router();

const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 20;
type RateLimitBucket = { count: number; resetAt: number };
const requestsByIp = new Map<string, RateLimitBucket>();

const limitChatbotRequests: RequestHandler = (req, res, next) => {
  const now = Date.now();
  const clientKey = req.ip || req.socket.remoteAddress || "unknown";
  let bucket = requestsByIp.get(clientKey);

  if (!bucket || now >= bucket.resetAt) {
    bucket = { count: 0, resetAt: now + WINDOW_MS };
    requestsByIp.set(clientKey, bucket);
  }

  if (bucket.count >= MAX_REQUESTS) {
    const retryAfter = Math.max(1, Math.ceil((bucket.resetAt - now) / 1000));
    res.setHeader("Retry-After", String(retryAfter));
    res.setHeader("RateLimit-Limit", String(MAX_REQUESTS));
    res.setHeader("RateLimit-Remaining", "0");
    res.setHeader("RateLimit-Reset", String(Math.ceil(bucket.resetAt / 1000)));
    return res.status(429).json({
      success: false,
      assistantName: "BloodBridge AI",
      assistantType: "AI chatbot",
      message: "You've reached the BloodBridge AI chat limit for now. Please try again in a few minutes.",
    });
  }

  bucket.count += 1;
  res.setHeader("RateLimit-Limit", String(MAX_REQUESTS));
  res.setHeader("RateLimit-Remaining", String(MAX_REQUESTS - bucket.count));
  res.setHeader("RateLimit-Reset", String(Math.ceil(bucket.resetAt / 1000)));

  if (requestsByIp.size > 5000) {
    for (const [key, value] of requestsByIp) {
      if (now >= value.resetAt) requestsByIp.delete(key);
    }
  }

  next();
};

router.get("/status", getChatbotStatus);
router.post("/", limitChatbotRequests, askDonationAssistant);

export default router;
