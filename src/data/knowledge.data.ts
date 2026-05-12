import type { KnowledgeDocument } from "../types/chat.type.js";

export const knowledgeBase: KnowledgeDocument[] = [
  {
    id: "timings-general",
    title: "Opening Hours",
    category: "operations",
    content:
      "Royal Indian Kitchen is open every day from 10:00 AM to 11:00 PM. Breakfast service is strongest between 10:00 AM and 12:30 PM, lunch from 12:30 PM to 4:00 PM, and dinner from 7:00 PM to 11:00 PM.",
    tags: ["timing", "hours", "breakfast", "lunch", "dinner", "open"],
  },
  {
    id: "delivery-area",
    title: "Delivery Coverage",
    category: "delivery",
    content:
      "Home delivery is available within a 7 kilometer radius of Banjara Hills. Typical delivery time is 35 to 50 minutes depending on traffic and weather. Bulk orders should be placed at least 90 minutes in advance.",
    tags: ["delivery", "home delivery", "radius", "time", "bulk order"],
  },
  {
    id: "booking-policy",
    title: "Table Booking Policy",
    category: "booking",
    content:
      "Table booking is available for small groups and family dining. Walk-ins are welcome, but guests are encouraged to book ahead for evenings, weekends, and groups above 6 people. Party and event dining can be coordinated by phone.",
    tags: ["booking", "reservation", "table", "party order", "weekend"],
  },
  {
    id: "payment-methods",
    title: "Payment Methods",
    category: "payments",
    content:
      "The hotel accepts cash, UPI, credit cards, and debit cards for dine-in, takeaway, and delivery orders.",
    tags: ["payment", "upi", "cash", "card", "debit", "credit"],
  },
  {
    id: "customization-policy",
    title: "Food Customization",
    category: "menu",
    content:
      "Guests can request mild, medium, or spicy preparation for many curries and biryani dishes. Jain-style preparation may be possible for select veg items when requested in advance. Availability of deep customization depends on kitchen rush.",
    tags: ["customization", "spicy", "jain", "veg", "kitchen"],
  },
  {
    id: "group-dining",
    title: "Group and Party Orders",
    category: "events",
    content:
      "The hotel supports party orders, office lunches, and family gatherings. For groups above 10 guests or catering-style requests, customers should share headcount, preferred dishes, date, and service type for a custom quote.",
    tags: ["party", "group", "office lunch", "catering", "quote"],
  },
  {
    id: "parking-info",
    title: "Parking Availability",
    category: "facilities",
    content:
      "Limited street-side parking is usually available near the restaurant, and staff can guide guests on nearby parking options during busy hours.",
    tags: ["parking", "car", "facilities"],
  },
  {
    id: "current-offers",
    title: "Current Offers",
    category: "offers",
    content:
      "Weekday lunch guests often prefer the Veg Thali for value. Seasonal offers and combo availability may change, so the bot should present currently known combos and invite the customer to confirm by phone for large orders.",
    tags: ["offer", "combo", "veg thali", "lunch", "value"],
  },
];
