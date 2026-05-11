import { Router } from "express";
import { chatWithBot } from "../controllers/chat.controller.js";

const router = Router();

router.post("/chat", chatWithBot);

export default router;