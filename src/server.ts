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
import chatbotRoutes from "./modules/chatbot/chatbot.routes";
import contactRoutes from "./modules/contact/contact.routes";
dotenv.config();

const app = express();

app.use(cors());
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