import { callOpenAI, patientSummary } from "../_lib/openai.js";
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  try {
    const { patientProfile, goals, sessionDescription } = req.body || {};
    const result = await callOpenAI([
      {
        role: "system",
        content: "You are a licensed occupational therapist writing Medicare-compliant clinical documentation. Rules: Subjective must include patient o
