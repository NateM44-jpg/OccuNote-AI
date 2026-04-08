import dotenv from "dotenv";
import express from "express";
import cors from "cors";

dotenv.config();

const app = express();
const port = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const frameDescriptions = {
  MOHO: "Model of Human Occupation with emphasis on volition, habituation, performance capacity, and environment.",
  PEO: "Person-Environment-Occupation model emphasizing fit between client factors, context, and occupation.",
  Biomechanical: "Biomechanical frame of reference focused on ROM, strength, endurance, edema, and physical capacity.",
  Rehabilitative: "Rehabilitative frame of reference emphasizing compensation, adaptation, and environmental modification.",
  "Sensory Integration": "Sensory Integration frame of reference focused on processing, regulation, praxis, and participation."
};

function patientSummary(profile) {
  return {
    ...profile,
    frameDescription: frameDescriptions[profile.frameOfReference] || profile.frameOfReference
  };
}

async function callOpenAI(messages) {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error("Missing OPENAI_API_KEY in the server environment.");
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: "gpt-4o",
      temperature: 0.4,
      response_format: { type: "json_object" },
      messages
    })
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`OpenAI request failed: ${response.status} ${errorText}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("OpenAI response did not include message content.");
  }

  return JSON.parse(content);
}

app.post("/api/goals", async (req, res) => {
  try {
    const { patientProfile } = req.body;

    const result = await callOpenAI([
      {
        role: "system",
        content:
          "You are a licensed occupational therapist specializing in occupation-based practice. Generate SMART goals following these strict rules: (1) Each goal MUST begin by naming the patient's specific meaningful occupation, such as 'During meal preparation...' or 'While caring for her two children...'. (2) Include a measurable baseline and target, such as 'from mod assist to min assist' or 'from 2/10 to 7/10 pain-free ROM'. (3) Use action verbs: 'will demonstrate', 'will perform', or 'will complete'. (4) Include a timeframe, such as 'within 6 treatment sessions'. (5) Goals must reflect the selected frame of reference. (6) Never write generic deficit-focused goals; every goal must be anchored to a meaningful occupation the patient values. Return valid JSON with key goals as an array of 3 to 5 strings."
      },
      {
        role: "user",
        content: JSON.stringify({
          task: "Generate SMART goals",
          patientProfile: patientSummary(patientProfile)
        })
      }
    ]);

    res.json({
      goals: Array.isArray(result.goals) ? result.goals : []
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post("/api/soap-note", async (req, res) => {
  try {
    const { patientProfile, goals, sessionDescription } = req.body;

    const result = await callOpenAI([
      {
        role: "system",
        content:
          "You are a licensed occupational therapist writing Medicare-compliant clinical documentation. Rules: Subjective must include patient or caregiver report, pain or fatigue ratings, and response to prior HEP. Objective must include specific functional performance data, standardized assessment scores if applicable, and measurable observations using numbers, percentages, or assist levels such as min, mod, or max. Assessment must justify SKILLED occupational therapy services explicitly, reference functional gains tied to goals, and note barriers to progress. Plan must include frequency and duration, next session focus, and HEP updates. Compliance check rules: flag 'vague functional language' if Objective lacks measurable data; flag 'missing skilled justification' if Assessment does not explicitly state why skilled OT is required; flag 'no measurable progress indicators' if no numbers or assist levels appear; flag 'missing patient response' if Subjective omits the patient's verbal or behavioral response. For each flagged item, include a suggestion field with a one-sentence example fix. Return valid JSON with keys soapNote and complianceCheck. soapNote must be an object with Subjective, Objective, Assessment, and Plan strings. complianceCheck must be an array of objects with issue, status, guidance, and suggestion. Status must be either 'flagged' or 'clear'. Include all four compliance categories in the array."
      },
      {
        role: "user",
        content: JSON.stringify({
          task: "Generate SOAP note and compliance review",
          patientProfile: patientSummary(patientProfile),
          goals,
          sessionDescription
        })
      }
    ]);

    res.json({
      soapNote: result.soapNote || {},
      complianceCheck: Array.isArray(result.complianceCheck) ? result.complianceCheck : []
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(port, () => {
  console.log(`OccuNote AI server listening on port ${port}`);
});
