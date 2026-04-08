export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const { patientProfile } = req.body || {};
    const frameDescriptions = { MOHO: "Model of Human Occupation", PEO: "Person-Environment-Occupation model", Biomechanical: "Biomechanical frame of reference", Rehabilitative: "Rehabilitative frame of reference", "Sensory Integration": "Sensory Integration frame of reference" };
    const profile = { ...patientProfile, frameDescription: frameDescriptions[patientProfile.frameOfReference] || patientProfile.frameOfReference };
    const response = await fetch("https://api.openai.com/v1/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.OPENAI_API_KEY }, body: JSON.stringify({ model: "gpt-4o", temperature: 0.4, response_format: { type: "json_object" }, messages: [{ role: "system", content: "You are a licensed occupational therapist. Generate SMART goals. Each goal MUST begin with the patient specific meaningful occupation. Include measurable baseline and target. Use action verbs: will demonstrate, will perform, will complete. Include timeframe. Goals must reflect the frame of reference. Never write generic goals. Return valid JSON with key goals as array of 3 to 5 strings." }, { role: "user", content: JSON.stringify({ task: "Generate SMART goals", patientProfile: profile }) }] }) });
    const data = await response.json();
    const result = JSON.parse(data.choices[0].message.content);
    return res.status(200).json({ goals: Array.isArray(result.goals) ? result.goals : [] });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}