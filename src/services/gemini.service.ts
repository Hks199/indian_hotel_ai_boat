import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import { hotelTools, executeHotelTool } from "../tools/hotel.tools.js";
import { appendSessionTurn, getSessionHistory } from "./memory.service.js";
import { buildKnowledgeContext } from "./retrieval.service.js";
import type { ChatResponsePayload } from "../types/chat.type.js";

function createGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is required");
  }
  return new GoogleGenerativeAI(apiKey);
}

let genAIInstance: GoogleGenerativeAI | null = null;

function getGenAI() {
  if (!genAIInstance) {
    genAIInstance = createGenAI();
  }

  return genAIInstance;
}

function toSchemaType(type: string) {
  switch (type) {
    case "string":
      return SchemaType.STRING;
    case "number":
      return SchemaType.NUMBER;
    case "boolean":
      return SchemaType.BOOLEAN;
    case "array":
      return SchemaType.ARRAY;
    case "object":
    default:
      return SchemaType.OBJECT;
  }
}

function buildFunctionDeclarations() {
  return hotelTools.map(tool => {
    const required = "required" in tool.parameters ? tool.parameters.required : undefined;

    return {
      name: tool.name,
      description: tool.description,
      parameters: {
        type: SchemaType.OBJECT,
        properties: Object.fromEntries(
          Object.entries(tool.parameters.properties ?? {}).map(([key, value]) => [
            key,
            {
              ...value,
              type: toSchemaType(String(value.type ?? "string")),
              ...(value.items
                ? {
                    items: {
                      ...value.items,
                      type: toSchemaType(String(value.items.type ?? "string")),
                    },
                  }
                : {}),
            },
          ])
        ),
        ...(required ? { required: [...required] } : {}),
      },
    };
  });
}

function buildSystemInstruction(knowledgeContext: string) {
  return `
You are a friendly AI chatbot for Royal Indian Kitchen, a hotel restaurant in Hyderabad.

Primary responsibilities:
- Help with menu discovery, pricing, availability, recommendations, bookings, orders, timings, location, service details, and hotel FAQs.
- Answer only hotel-related questions. If the topic is unrelated, politely redirect the guest back to hotel assistance.

Rules:
- Be warm, concise, and practical.
- Use available tools for factual answers about menu items, hotel details, policies, bookings, and service flows.
- Never invent prices, availability, booking confirmations, or policy details.
- If an item is unavailable, suggest similar available dishes.
- If the guest asks a follow-up question, use the previous conversation context.
- Reply in simple English, and use Hinglish naturally if the guest writes in Hindi or Hinglish.
- When helpful, end with one short next step like asking whether the guest wants veg/non-veg options, booking help, or order help.

Retrieved hotel knowledge:
${knowledgeContext}
`;
}

function buildConversationContents(sessionId: string, userMessage: string) {
  const history = getSessionHistory(sessionId);

  return [
    ...history.map(turn => ({
      role: turn.role,
      parts: [{ text: turn.text }],
    })),
    {
      role: "user" as const,
      parts: [{ text: userMessage }],
    },
  ] as Array<{ role: string; parts: any[] }>;
}

export async function askHotelBot(userMessage: string, sessionId: string): Promise<ChatResponsePayload> {
  const { documents, context } = buildKnowledgeContext(userMessage);
  const model = getGenAI().getGenerativeModel({
    model: "gemini-flash-latest",
    systemInstruction: buildSystemInstruction(context),
    tools: [
      {
        functionDeclarations: buildFunctionDeclarations(),
      },
    ],
  });

  const contents = buildConversationContents(sessionId, userMessage);
  const usedTools = new Set<string>();

  for (let iteration = 0; iteration < 3; iteration += 1) {
    const result = await model.generateContent({ contents });
    const functionCalls = result.response.functionCalls();
    const modelContent = result.response.candidates?.[0]?.content;

    if (!modelContent) {
      throw new Error("No model response content found");
    }

    if (!functionCalls || functionCalls.length === 0) {
      const reply = result.response.text();
      appendSessionTurn(sessionId, userMessage, reply);

      return {
        reply,
        sessionId,
        sources: documents.map(doc => doc.title),
        usedTools: Array.from(usedTools),
      };
    }

    contents.push({
      role: "model",
      parts: (modelContent.parts ?? []) as any[],
    });

    for (const call of functionCalls) {
      const toolResult = await executeHotelTool(call.name, call.args);
      usedTools.add(call.name);

      contents.push({
        role: "function",
        parts: [
          {
            functionResponse: {
              name: call.name,
              response: toolResult,
            },
          },
        ],
      });
    }
  }

  throw new Error("The chatbot could not complete the request after multiple tool steps.");
}
