import { knowledgeBase } from "../data/knowledge.data.js";
import type { KnowledgeDocument, RetrievedDocument } from "../types/chat.type.js";

const synonymGroups = [
  ["timing", "time", "hours", "open", "close", "closing"],
  ["delivery", "home", "takeaway", "parcel"],
  ["booking", "reservation", "reserve", "table"],
  ["party", "group", "event", "catering", "bulk"],
  ["payment", "upi", "cash", "card"],
  ["veg", "vegetarian", "paneer", "dal", "jain"],
  ["spicy", "mild", "medium", "masala"],
  ["parking", "car", "vehicle"],
  ["offer", "combo", "deal", "value"],
];

function normalize(text: string) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, " ");
}

function tokenize(text: string) {
  return normalize(text)
    .split(/\s+/)
    .map(token => token.trim())
    .filter(Boolean);
}

function expandTokens(tokens: string[]) {
  const expanded = new Set(tokens);

  for (const group of synonymGroups) {
    const matched = group.some(item => expanded.has(item));
    if (matched) {
      for (const item of group) {
        expanded.add(item);
      }
    }
  }

  return expanded;
}

function scoreDocument(queryTokens: Set<string>, doc: KnowledgeDocument) {
  const docTokens = tokenize(`${doc.title} ${doc.category} ${doc.content} ${doc.tags.join(" ")}`);
  let score = 0;

  for (const token of docTokens) {
    if (queryTokens.has(token)) {
      score += 3;
    }
  }

  for (const tag of doc.tags) {
    if (queryTokens.has(normalize(tag))) {
      score += 5;
    }
  }

  return score;
}

export function retrieveKnowledge(query: string, limit = 3): RetrievedDocument[] {
  const expandedQuery = expandTokens(tokenize(query));

  return knowledgeBase
    .map(doc => ({
      ...doc,
      score: scoreDocument(expandedQuery, doc),
    }))
    .filter(doc => doc.score > 0)
    .sort((left, right) => right.score - left.score)
    .slice(0, limit);
}

export function buildKnowledgeContext(query: string) {
  const documents = retrieveKnowledge(query, 3);

  if (documents.length === 0) {
    return {
      documents,
      context: "No additional hotel knowledge snippets were matched for this query.",
    };
  }

  const context = documents
    .map(doc => `${doc.title}: ${doc.content}`)
    .join("\n");

  return { documents, context };
}
