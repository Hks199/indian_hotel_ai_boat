import { Router } from "express";
import { chatWithBot, resetChatSession } from "../controllers/chat.controller.js";

const router = Router();

router.post("/chat", chatWithBot);
router.post("/chat/reset", resetChatSession);

export default router;
