const frameDescriptions = {
  MOHO: "Model of Human Occupation with emphasis on volition, habituation, performance capacity, and environment.",
  PEO: "Person-Environment-Occupation model emphasizing fit between client factors, context, and occupation.",
  Biomechanical: "Biomechanical frame of reference focused on ROM, strength, endurance, edema, and physical capacity.",
  Rehabilitative: "Rehabilitative frame of reference emphasizing compensation, adaptation, and environmental modification.",
  "Sensory Integration": "Sensory Integration frame of reference focused on processing, regulation, praxis, and participation."
};
export function patientSummary(profile) {
  return { ...profile, frameDescription: frameDescriptions[profile.frameOfReference] || profile.frameOfReference };
}
const frameDescriptions = {
  MOHO: "Model of Human Occupation with emphasis on volition, habituation, performance capacity, and environment.",
  PEO: "Person-Environment-Occupation model emphasizing fit between client factors, context, and occupation.",
  Biomechanical: "Biomechanical frame of reference focused on ROM, strength, endurance, edema, and physical capacity.",
  Rehabilitative: "Rehabilitative frame of reference emphasizing compensation, adaptation, and environmental modification.",
  "Sensory Integration": "Sensory Integration frame of reference focused on processing, regulation, praxis, and participation."
};
export function patientSummary(profile) {
  return {
    ...profile,
    frameDescription: frameDescriptions[profile.frameOfReference] || profile.frameOfReference
  };
}
export async function callOpenAI(messages) {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("Missing OPENAI_API_KEY in the server environment.");
  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: "gpt-4o", temperature: 0.4, response_format: { type: "json_object" }, messages })
  });
  if (!response.ok) { const errorText = await response.text(); throw new Error(`OpenAI request failed: ${response.status} ${errorText}`); }
  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error("OpenAI response did not include message content.");
  return JSON.parse(content);
}
