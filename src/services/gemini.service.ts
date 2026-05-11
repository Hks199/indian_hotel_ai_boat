import { GoogleGenerativeAI, SchemaType } from "@google/generative-ai";
import { hotelTools, executeHotelTool } from "../tools/hotel.tools.js";

function createGenAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is required");
  }
  return new GoogleGenerativeAI(apiKey);
}

export async function askHotelBot(userMessage: string) {
  const systemInstruction = `
You are a friendly AI chatbot for an Indian hotel.
Hotel offers Indian food: veg, non-veg, biryani, south Indian, sweets, beverages.

Rules:
- Answer only hotel, food, menu, timing, location, order, booking and service related questions.
- Be polite and short.
- If user asks menu/price/timing/location, use available hotel tools.
- If item is unavailable, suggest similar Indian food.
- Do not invent prices.
- Reply in simple English or Hinglish if user uses Hindi.
`;

  const genAI = createGenAI();
  const model = genAI.getGenerativeModel({
    model: "gemini-flash-latest",
    systemInstruction,
    tools: [
      {
        functionDeclarations: [
          {
            name: "getHotelInfo",
            description: hotelTools[0].description,
            parameters: {
              type: SchemaType.OBJECT,
              properties: {},
            },
          },
          {
            name: "searchMenu",
            description: hotelTools[1].description,
            parameters: {
              type: SchemaType.OBJECT,
              properties: {
                query: {
                  type: SchemaType.STRING,
                  description: "Food name or category",
                },
              },
              required: ["query"],
            },
          },
        ],
      },
    ],
  });

  const result = await model.generateContent(userMessage);

  const functionCalls = result.response.functionCalls();

  if (!functionCalls || functionCalls.length === 0) {
    return result.response.text();
  }

  const toolResponses: { name: string; response: any }[] = [];

  for (const call of functionCalls) {
    const toolResult = await executeHotelTool(call.name, call.args);
    toolResponses.push({
      name: call.name,
      response: toolResult,
    });
  }

  // Build conversation history including the model's function call
  const modelContent = result.response.candidates?.[0]?.content;
  if (!modelContent) {
    throw new Error("No model response content found");
  }

  const contents = [
    {
      role: "user",
      parts: [{ text: userMessage }],
    },
    {
      role: "model",
      parts: modelContent.parts,
    },
    ...functionCalls.map((call, index) => ({
      role: "function",
      parts: [
        {
          functionResponse: {
            name: call.name,
            response: toolResponses[index]!.response,
          },
        },
      ],
    })),
  ];

  const followUpResult = await model.generateContent({
    contents,
  });

  return followUpResult.response.text();
} 