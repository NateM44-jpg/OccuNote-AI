import { callOpenAI, patientSummary } from "../_lib/openai.js";
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  try {
    const { patientProfile } = req.body || {};
    const result = await callOpenAI([
      {
        role: "system",
        content: "You are a licensed occupational therapist specializing in occupation-based practice. Generate SMART goals following these strict rules: (1) Each goal MUST begin by naming the patient's specific meaningful occupation, such as 'During meal preparation...' or 'While caring for her two children...'. (2) Include a measurable baseline and target, such as 'from mod assist to min assist' or 'from 2/10 to 7/10 pain-free ROM'. (3) Use action verbs: 'will demonstrate', 'will perform', or 'will complete'. (4) Include a timeframe, such as 'within 6 treatment sessions'. (5) Goals must reflect the selected frame of reference. (6) Never write generic deficit-focused goals; every goal must be anchored to a meaningful occupation the patient values. Return valid JSON with key goals as an array of 3 to 5 strings."
      },
      {
        role: "user",
        content: JSON.stringify({ task: "Generate SMART goals", patientProfile: patientSummary(patientProfile) })
      }
    ]);
    return res.status(200).json({ goals: Array.isArray(result.goals) ? result.goals : [] });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}
