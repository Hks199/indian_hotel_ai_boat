import { z } from "zod";
import { hotelInfo, menu } from "../data/hotel.data.js";
import { retrieveKnowledge } from "../services/retrieval.service.js";
import type { BookingRequest, MenuItem, OrderRequest } from "../types/chat.type.js";

const searchMenuArgsSchema = z.object({
  query: z.string().trim().min(1).optional(),
  category: z.string().trim().min(1).optional(),
  isVeg: z.boolean().optional(),
  maxPrice: z.number().positive().optional(),
  mealType: z.enum(["breakfast", "lunch", "dinner", "all-day"]).optional(),
});

const recommendationArgsSchema = z.object({
  mood: z.string().trim().min(1).optional(),
  isVeg: z.boolean().optional(),
  maxPrice: z.number().positive().optional(),
  peopleCount: z.number().int().positive().optional(),
  mealType: z.enum(["breakfast", "lunch", "dinner", "all-day"]).optional(),
});

const bookingArgsSchema = z.object({
  name: z.string().trim().min(1).optional(),
  peopleCount: z.number().int().positive().optional(),
  date: z.string().trim().min(1).optional(),
  time: z.string().trim().min(1).optional(),
  notes: z.string().trim().min(1).optional(),
});

const orderArgsSchema = z.object({
  items: z.array(z.string().trim().min(1)).min(1).optional(),
  deliveryType: z.enum(["dine-in", "takeaway", "delivery"]).optional(),
  notes: z.string().trim().min(1).optional(),
});

const knowledgeArgsSchema = z.object({
  query: z.string().trim().min(1),
});

function normalize(text: string) {
  return text.toLowerCase();
}

function matchesQuery(item: MenuItem, query: string) {
  const normalizedQuery = normalize(query);
  const haystack = [
    item.name,
    item.category,
    item.description,
    ...item.tags,
    item.isVeg ? "veg vegetarian" : "non veg chicken mutton",
  ]
    .join(" ")
    .toLowerCase();

  return haystack.includes(normalizedQuery);
}

function formatMenuItems(items: MenuItem[]) {
  return items.map(item => ({
    name: item.name,
    category: item.category,
    price: item.price,
    isVeg: item.isVeg,
    spiceLevel: item.spiceLevel,
    mealType: item.mealType,
    description: item.description,
    available: item.available,
  }));
}

function recommendMenu(args: z.infer<typeof recommendationArgsSchema>) {
  const { isVeg, maxPrice, mealType, mood, peopleCount } = args;

  const candidates = menu
    .filter(item => item.available)
    .filter(item => isVeg === undefined || item.isVeg === isVeg)
    .filter(item => maxPrice === undefined || item.price <= maxPrice)
    .filter(item => mealType === undefined || item.mealType === mealType || item.mealType === "all-day")
    .filter(item => {
      if (!mood) {
        return true;
      }

      const keywords = mood.toLowerCase();
      return (
        item.name.toLowerCase().includes(keywords) ||
        item.description.toLowerCase().includes(keywords) ||
        item.tags.some(tag => tag.toLowerCase().includes(keywords))
      );
    })
    .sort((left, right) => left.price - right.price);

  const shortlisted = candidates.slice(0, peopleCount && peopleCount > 3 ? 4 : 3);

  if (shortlisted.length === 0) {
    return {
      message: "No direct recommendation matched those preferences.",
      fallbackSuggestions: formatMenuItems(menu.filter(item => item.available).slice(0, 3)),
    };
  }

  return {
    message: "Recommended dishes based on the guest preferences.",
    items: formatMenuItems(shortlisted),
  };
}

export const hotelTools = [
  {
    name: "getHotelInfo",
    description: "Get hotel basic information like name, location, timing, phone, cuisines, services, and payment methods.",
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "searchMenu",
    description: "Search the menu using food name, category, veg preference, meal type, or budget.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "Food name, cuisine, category, or natural-language menu request." },
        category: { type: "string", description: "Menu category such as Biryani, South Indian, Dessert, Bread." },
        isVeg: { type: "boolean", description: "Whether the guest wants only vegetarian dishes." },
        maxPrice: { type: "number", description: "Maximum budget per item in INR." },
        mealType: {
          type: "string",
          enum: ["breakfast", "lunch", "dinner", "all-day"],
          description: "Relevant meal period if the guest mentioned one.",
        },
      },
    },
  },
  {
    name: "recommendMenuItems",
    description: "Recommend dishes based on mood, budget, veg preference, guest count, or meal type.",
    parameters: {
      type: "object",
      properties: {
        mood: { type: "string", description: "Preference like spicy, light, filling, value meal, creamy, dessert." },
        isVeg: { type: "boolean", description: "Whether only vegetarian dishes should be recommended." },
        maxPrice: { type: "number", description: "Maximum budget per dish in INR." },
        peopleCount: { type: "number", description: "Number of guests to recommend for." },
        mealType: {
          type: "string",
          enum: ["breakfast", "lunch", "dinner", "all-day"],
          description: "Relevant meal period if the guest mentioned one.",
        },
      },
    },
  },
  {
    name: "searchKnowledgeBase",
    description: "Retrieve hotel policy, booking, delivery, offers, parking, or service details from the knowledge base.",
    parameters: {
      type: "object",
      properties: {
        query: { type: "string", description: "The user question to search against hotel FAQs and policy knowledge." },
      },
      required: ["query"],
    },
  },
  {
    name: "createBookingRequest",
    description: "Prepare a structured table booking request when the guest shares reservation details.",
    parameters: {
      type: "object",
      properties: {
        name: { type: "string", description: "Guest name if provided." },
        peopleCount: { type: "number", description: "Number of guests." },
        date: { type: "string", description: "Requested booking date." },
        time: { type: "string", description: "Requested booking time." },
        notes: { type: "string", description: "Special instructions such as birthday, kids, or seating preference." },
      },
    },
  },
  {
    name: "createOrderRequest",
    description: "Prepare a structured order summary when the guest wants takeaway or delivery.",
    parameters: {
      type: "object",
      properties: {
        items: {
          type: "array",
          items: { type: "string" },
          description: "Menu items the guest wants to order.",
        },
        deliveryType: {
          type: "string",
          enum: ["dine-in", "takeaway", "delivery"],
          description: "Preferred fulfilment mode.",
        },
        notes: { type: "string", description: "Special instructions or address note." },
      },
    },
  },
] as const;

export async function executeHotelTool(name: string, args: unknown) {
  if (name === "getHotelInfo") {
    return hotelInfo;
  }

  if (name === "searchMenu") {
    const parsedArgs = searchMenuArgsSchema.parse(args ?? {});
    const result = menu
      .filter(item => parsedArgs.isVeg === undefined || item.isVeg === parsedArgs.isVeg)
      .filter(item => parsedArgs.maxPrice === undefined || item.price <= parsedArgs.maxPrice)
      .filter(item => parsedArgs.mealType === undefined || item.mealType === parsedArgs.mealType || item.mealType === "all-day")
      .filter(item => parsedArgs.category === undefined || normalize(item.category).includes(normalize(parsedArgs.category)))
      .filter(item => parsedArgs.query === undefined || matchesQuery(item, parsedArgs.query));

    return result.length > 0
      ? formatMenuItems(result)
      : { message: "No matching menu items were found. Suggest a nearby category, budget, or veg/non-veg preference." };
  }

  if (name === "recommendMenuItems") {
    const parsedArgs = recommendationArgsSchema.parse(args ?? {});
    return recommendMenu(parsedArgs);
  }

  if (name === "searchKnowledgeBase") {
    const parsedArgs = knowledgeArgsSchema.parse(args ?? {});
    const matches = retrieveKnowledge(parsedArgs.query, 3);

    return matches.length > 0
      ? matches.map(doc => ({
          title: doc.title,
          category: doc.category,
          content: doc.content,
          score: doc.score,
        }))
      : {
          message: "No specific FAQ or policy snippet matched that question.",
        };
  }

  if (name === "createBookingRequest") {
    const booking = bookingArgsSchema.parse(args ?? {}) as BookingRequest;

    return {
      status: "pending_confirmation",
      booking,
      message:
        "Booking request captured. Please confirm the guest name, people count, date, and time with the customer or direct them to call the hotel for final confirmation.",
    };
  }

  if (name === "createOrderRequest") {
    const order = orderArgsSchema.parse(args ?? {}) as OrderRequest;

    return {
      status: "pending_confirmation",
      order,
      message:
        "Order request captured. Please confirm item names, quantity, fulfilment mode, and final delivery details before placing the order.",
    };
  }

  return { error: "Tool not found" };
}
