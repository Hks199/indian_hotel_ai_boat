import type { Request, Response } from "express";
import { z } from "zod";
import { askHotelBot } from "../services/gemini.service.js";

const chatSchema = z.object({
  message: z.string().min(1, "Message is required"),
});

export async function chatWithBot(req: Request, res: Response) {
  try {
    const { message } = chatSchema.parse(req.body);

    const reply = await askHotelBot(message);

    return res.status(200).json({
      success: true,
      reply,
    });
  } catch (error: any) {
    console.error("Chat error:", error);
    if (error.message && error.message.includes("quota")) {
      return res.status(200).json({
        success: true,
        reply: "Sorry, I'm currently experiencing high demand. Please try again later.",
      });
    }
    return res.status(400).json({
      success: false,
      message: error.message || "An error occurred",
    });
  }
}