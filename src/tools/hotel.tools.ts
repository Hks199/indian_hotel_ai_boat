import { hotelInfo, menu } from "../data/hotel.data.js";

export const hotelTools = [
  {
    name: "getHotelInfo",
    description: "Get hotel basic information like name, location, timing, phone and services.",
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "searchMenu",
    description: "Search Indian food menu by food name or category.",
    parameters: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Food name or category, for example biryani, paneer, veg, dosa",
        },
      },
      required: ["query"],
    },
  },
] as const;

export async function executeHotelTool(name: string, args: any) {
  if (name === "getHotelInfo") {
    return hotelInfo;
  }

  if (name === "searchMenu") {
    const query = String(args.query || "").toLowerCase();

    const result = menu.filter(
      item =>
        item.name.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query)
    );

    return result.length
      ? result
      : { message: "No matching item found. Suggest another Indian dish from our menu." };
  }

  return { error: "Tool not found" };
}