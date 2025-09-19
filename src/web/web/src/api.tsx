import axios from "axios";

const api = axios.create({
  baseURL: "https://localhost:7296/api",//import.meta.env.VITE_API_BASE,
  withCredentials: false
});

export default {
  getMetadata: () => api.get("/metadata").then(r => r.data),
  getDigest: () => api.get("/digest").then(r => r.data),
  getSentiment: (bank: string, quarter: string) =>
    api.get("/sentiment", { params: { bank, quarter } }).then(r => r.data),
  getEntities: (bank: string, quarter: string) =>
    api.get("/entities/top", { params: { bank, quarter } }).then(r => r.data),
  getTopics: (bank: string, quarter: string) =>
    api.get("/topics", { params: { bank, quarter } }).then(r => r.data),
  getTopicRepresentatives: (bank: string, quarter: string, topicId: number) =>
    api.get("/topics/representatives", { params: { bank, quarter, topicId } }).then(r => r.data),
  getSentences: (bank: string, quarter: string, section?: string, label="negative", top=20) =>
    api.get("/sentences", { params: { bank, quarter, section, label, top } }).then(r => r.data),
  getEntityTrend: (bank: string, place: string, lookback = 6, latest = "2025Q3") =>
  api.get("/entities/trend", { params: { bank, place, lookback, latest } }).then(r => r.data),
  ask: (question: string, bank: string, quarter: string) =>
    api.post("/ask", { question, bank, quarter }).then(r => r.data),
};
