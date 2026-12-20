import express, { Request, Response } from "express";
import cors from "cors";
import dotenv from "dotenv";
import connectDB from "./config/db";
import authRoutes from "./modules/auth/auth.routes";
import { verifyToken, AuthRequest } from "./middlewares/auth.middleware";
import userRoutes from "./modules/users/user.routes";
import donationRoutes from "./modules/donations/donation.routes";
import adminRoutes from "./modules/users/admin.routes";
import statsRoutes from "./modules/users/stats.routes";
import fundingRoutes from "./modules/fundings/funding.routes";
import { stripeWebhook } from "./modules/fundings/funding.controller";
import chatbotRoutes from "./modules/chatbot/chatbot.routes";
import contactRoutes from "./modules/contact/contact.routes";

// Load local .env values, including replacing an empty inherited variable.
// Non-empty deployment environment values remain authoritative.
dotenv.config();
if (!process.env.GEMINI_API_KEY?.trim()) {
  const localEnv = dotenv.config({ override: true });
  if (localEnv.parsed?.GEMINI_API_KEY?.trim()) {
    process.env.GEMINI_API_KEY = localEnv.parsed.GEMINI_API_KEY.trim();
  }
}

console.log(
  "[ENV CHECK] Gemini key loaded:",
  Boolean(process.env.GEMINI_API_KEY?.trim())
);

const app = express();
app.set("trust proxy", 1);

const allowedOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

if (process.env.NODE_ENV !== "production") {
  allowedOrigins.push("http://localhost:3000");
}

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser/server-to-server requests without an Origin header.
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.replace(/\/$/, "");
      if (allowedOrigins.includes(normalizedOrigin)) {
        return callback(null, true);
      }
      return callback(new Error("Origin is not allowed by BloodBridge CORS policy."));
    },
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
// Stripe requires the unmodified raw request body to verify webhook signatures.
app.post("/api/funding/webhook", express.raw({ type: "application/json" }), stripeWebhook);
// Avatar uploads arrive as base64 JSON (up to 5 MB decoded) before registration.
app.use("/api/users", express.json({ limit: "8mb" }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/donations", donationRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/funding", fundingRoutes);
app.use("/api/chatbot", chatbotRoutes);
app.use("/api/contact", contactRoutes);

app.get("/", (req: Request, res: Response) => {
  res.send("BloodBridge API is running!");
});

app.get("/api/health", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "BloodBridge Server is healthy",
  });
});
app.get(
  "/api/auth/me",
  verifyToken,
  (req: AuthRequest, res: Response) => {
    res.status(200).json({
      success: true,
      message: "Authenticated user information",
      user: req.user,
    });
  }
);
const PORT = process.env.PORT || 5000;

const startServer = async (): Promise<void> => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`BloodBridge server running on port ${PORT}`);
  });
};

startServer();
