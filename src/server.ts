import express, { Request, Response } from "express";
import cors from "cors";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req: Request, res: Response) => {
  res.send("BloodBridge API is running!");
});

app.get("/api/health", (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: "BloodBridge Server is healthy",
  });
});

const PORT = 5000;

app.listen(PORT, () => {
  console.log(`BloodBridge server running on port ${PORT}`);
});