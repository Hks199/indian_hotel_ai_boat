export type ChatRole = "user" | "model";

export interface ChatTurn {
  role: ChatRole;
  text: string;
  timestamp: string;
}

export interface ChatRequestBody {
  message: string;
  sessionId?: string;
}

export interface ChatResponsePayload {
  reply: string;
  sessionId: string;
  sources: string[];
  usedTools: string[];
}

export interface HotelInfo {
  name: string;
  location: string;
  openingHours: string;
  phone: string;
  services: string[];
  cuisines: string[];
  paymentMethods: string[];
}

export interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  isVeg: boolean;
  spiceLevel: "mild" | "medium" | "spicy";
  mealType: "breakfast" | "lunch" | "dinner" | "all-day";
  tags: string[];
  description: string;
  available: boolean;
}

export interface KnowledgeDocument {
  id: string;
  title: string;
  category: string;
  content: string;
  tags: string[];
}

export interface RetrievedDocument extends KnowledgeDocument {
  score: number;
}

export interface BookingRequest {
  name?: string;
  peopleCount?: number;
  date?: string;
  time?: string;
  notes?: string;
}

export interface OrderRequest {
  items?: string[];
  deliveryType?: "dine-in" | "takeaway" | "delivery";
  notes?: string;
}
