import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import chatRoutes from "./routes/chat.routes.js";

dotenv.config();
console.log("Environment variables loaded:", {
  GEMINI_API_KEY: process.env.GEMINI_API_KEY ? "SET" : "NOT SET",
  PORT: process.env.PORT,
});

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

app.get("/", (req, res) => {
  res.json({
    message: "Indian Hotel AI Chatbot API is running",
  });
});

app.get("/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    service: "indian-hotel-ai-chatbot",
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.use("/api/v1", chatRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
