export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  try {
    const { patientProfile, goals, sessionDescription } = req.body || {};
    const frameDescriptions = { MOHO: "Model of Human Occupation", PEO: "Person-Environment-Occupation model", Biomechanical: "Biomechanical frame of reference", Rehabilitative: "Rehabilitative frame of reference", "Sensory Integration": "Sensory Integration frame of reference" };
    const profile = { ...patientProfile, frameDescription: frameDescriptions[patientProfile.frameOfReference] || patientProfile.frameOfReference };
    const response = await fetch("https://api.openai.com/v1/chat/completions", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + process.env.OPENAI_API_KEY }, body: JSON.stringify({ model: "gpt-4o", temperature: 0.4, response_format: { type: "json_object" }, messages: [{ role: "system", content: "You are a licensed occupational therapist writing Medicare-compliant documentation. Return valid JSON with keys soapNote and complianceCheck. soapNote must have Subjective, Objective, Assessment, Plan strings. Objective must have measurable data. Assessment must justify skilled OT. complianceCheck must be array of 4 objects with issue, status, guidance, suggestion. Status is flagged or clear. Check for: vague functional language, missing skilled justification, no measurable progress indicators, missing patient response." }, { role: "user", content: JSON.stringify({ task: "Generate SOAP note", patientProfile: profile, goals, sessionDescription }) }] }) });
    const data = await response.json();
    const result = JSON.parse(data.choices[0].message.content);
    return res.status(200).json({ soapNote: result.soapNote || {}, complianceCheck: Array.isArray(result.complianceCheck) ? result.complianceCheck : [] });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}