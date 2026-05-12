import { randomUUID } from "node:crypto";
import type { Request, Response } from "express";
import { z } from "zod";
import { resetSession } from "../services/memory.service.js";
import { askHotelBot } from "../services/gemini.service.js";

const chatSchema = z.object({
  message: z.string().min(1, "Message is required"),
  sessionId: z.string().trim().min(1).optional(),
});

export async function chatWithBot(req: Request, res: Response) {
  const parsedBody = chatSchema.safeParse(req.body);

  if (!parsedBody.success) {
    return res.status(400).json({
      success: false,
      message: "Invalid request body",
      errors: parsedBody.error.flatten(),
    });
  }

  const sessionId =
    parsedBody.data.sessionId ??
    req.header("x-session-id") ??
    randomUUID();

  try {
    const result = await askHotelBot(parsedBody.data.message, sessionId);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error: unknown) {
    console.error("Chat error:", error);

    if (error instanceof Error && error.message.toLowerCase().includes("quota")) {
      return res.status(429).json({
        success: false,
        sessionId,
        message: "The chatbot is experiencing high demand right now. Please try again shortly.",
      });
    }

    if (error instanceof Error && error.message.includes("GEMINI_API_KEY")) {
      return res.status(500).json({
        success: false,
        sessionId,
        message: "Chatbot configuration is incomplete on the server.",
      });
    }

    return res.status(500).json({
      success: false,
      sessionId,
      message: error instanceof Error ? error.message : "An unexpected error occurred",
    });
  }
}

const resetSchema = z.object({
  sessionId: z.string().trim().min(1, "Session ID is required"),
});

export async function resetChatSession(req: Request, res: Response) {
  const parsedBody = resetSchema.safeParse(req.body);

  if (!parsedBody.success) {
    return res.status(400).json({
      success: false,
      message: "Session ID is required to reset chat history.",
    });
  }

  resetSession(parsedBody.data.sessionId);

  return res.status(200).json({
    success: true,
    message: "Chat session reset successfully.",
    sessionId: parsedBody.data.sessionId,
  });
}
