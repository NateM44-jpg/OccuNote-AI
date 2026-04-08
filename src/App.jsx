import { useState } from "react";

const steps = ["Patient Profile", "Goal Generator", "SOAP Note Generator"];

const frameOptions = [
  "MOHO",
  "PEO",
  "Biomechanical",
  "Rehabilitative",
  "Sensory Integration"
];

const frameDescriptions = {
  MOHO: "Volition, habituation, performance capacity, and environment",
  PEO: "Fit between person, environment, and occupation",
  Biomechanical: "ROM, strength, endurance, and physical capacity",
  Rehabilitative: "Compensation, adaptation, and environmental modification",
  "Sensory Integration": "Sensory processing, regulation, praxis, and participation"
};

const initialProfile = {
  patientName: "",
  age: "",
  diagnosis: "",
  occupations: "",
  deficits: "",
  frameOfReference: "MOHO"
};

const initialCompliance = [
  "Vague functional language",
  "Missing skilled justification",
  "Lack of measurable progress indicators",
  "Missing patient response"
].map((issue) => ({
  issue,
  status: "clear",
  guidance: "Run the SOAP note generator to review this area.",
  suggestion: ""
}));

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button className="copy-button" onClick={handleCopy}>
      {copied ? "Copied!" : "Copy to clipboard"}
    </button>
  );
}

function StepDot({ number, state, onClick, label }) {
  return (
    <button
      type="button"
      className={`step-pill ${state}`}
      onClick={onClick}
      aria-label={`Go to step ${number}: ${label}`}
    >
      <span className="step-number">
        {state === "complete" ? "✓" : number}
      </span>
      <strong>{label}</strong>
    </button>
  );
}

function App() {
  const [currentStep, setCurrentStep] = useState(1);
  const [patientProfile, setPatientProfile] = useState(initialProfile);
  const [goals, setGoals] = useState([]);
  const [sessionDescription, setSessionDescription] = useState("");
  const [soapNote, setSoapNote] = useState(null);
  const [complianceCheck, setComplianceCheck] = useState(initialCompliance);
  const [goalsLoading, setGoalsLoading] = useState(false);
  const [soapLoading, setSoapLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const canGenerateGoals =
    patientProfile.patientName.trim() &&
    patientProfile.age.trim() &&
    patientProfile.diagnosis.trim() &&
    patientProfile.occupations.trim() &&
    patientProfile.deficits.trim();

  const canGenerateSoap =
    goals.some((g) => g.trim().length > 0) &&
    sessionDescription.trim().length > 20;

  const handleProfileChange = (e) => {
    const { name, value } = e.target;
    setPatientProfile((prev) => ({ ...prev, [name]: value }));
  };

  const generateGoals = async () => {
    setGoalsLoading(true);
    setErrorMessage("");
    try {
      const res = await fetch("/api/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientProfile })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to generate goals.");
      setGoals(data.goals?.length ? data.goals : [""]);
      setCurrentStep(2);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setGoalsLoading(false);
    }
  };

  const generateSoapNote = async () => {
    setSoapLoading(true);
    setErrorMessage("");
    try {
      const res = await fetch("/api/soap-note", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patientProfile,
          goals: goals.filter((g) => g.trim()),
          sessionDescription
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to generate SOAP note.");
      setSoapNote(data.soapNote);
      setComplianceCheck(
        data.complianceCheck?.length ? data.complianceCheck : initialCompliance
      );
      setCurrentStep(3);
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setSoapLoading(false);
    }
  };

  const updateGoal = (i, value) =>
    setGoals((prev) => prev.map((g, idx) => (idx === i ? value : g)));

  const addGoal = () => setGoals((prev) => [...prev, ""]);

  const removeGoal = (i) =>
    setGoals((prev) => prev.filter((_, idx) => idx !== i));

  const resetAll = () => {
    setCurrentStep(1);
    setPatientProfile(initialProfile);
    setGoals([]);
    setSessionDescription("");
    setSoapNote(null);
    setComplianceCheck(initialCompliance);
    setErrorMessage("");
  };

  const soapText = soapNote
    ? ["Subjective", "Objective", "Assessment", "Plan"]
        .map((s) => `${s}:\n${soapNote[s] || ""}`)
        .join("\n\n")
    : "";

  const flaggedCount = complianceCheck.filter((c) => c.status === "flagged").length;

  return (
    <div className="app-shell">
      {/* Header */}
      <div className="hero-panel">
        <div>
          <p className="eyebrow">OccuNote AI</p>
          <h1>Occupation-centered clinical documentation.</h1>
          <p className="hero-copy">
            Generate SMART goals and Medicare-compliant SOAP notes from a single workflow —
            built for occupational therapists.
          </p>
        </div>
        <div className="hero-actions">
          <div className="hero-chip">
            <span>Model</span>
            <strong>gpt-4o</strong>
          </div>
          {(currentStep > 1 || goals.length > 0 || soapNote) && (
            <button className="reset-button" onClick={resetAll}>
              Start over
            </button>
          )}
        </div>
      </div>

      {/* Progress */}
      <div className="progress-card">
        <div className="progress-track" aria-hidden="true">
          <div
            className="progress-fill"
            style={{ width: `${((currentStep - 1) / 2) * 100}%` }}
          />
        </div>
        <div className="step-list">
          {steps.map((step, i) => {
            const n = i + 1;
            const state =
              n < currentStep ? "complete" : n === currentStep ? "active" : "upcoming";
            return (
              <StepDot
                key={step}
                number={n}
                label={step}
                state={state}
                onClick={() => {
                  if (n < currentStep || (n === 2 && goals.length > 0)) {
                    setCurrentStep(n);
                  }
                }}
              />
            );
          })}
        </div>
      </div>

      {errorMessage && (
        <div className="error-banner" role="alert">
          {errorMessage}
          <button onClick={() => setErrorMessage("")} className="error-dismiss">✕</button>
        </div>
      )}

      {/* Step 1 — Patient Profile */}
      {currentStep === 1 && (
        <section className="panel fade-in">
          <div className="section-header">
            <p>Step 1 of 3</p>
            <h2>Patient Profile</h2>
            <p className="section-sub">
              Fill in the patient's information. The more specific the occupations and
              deficits, the more clinically grounded the goals will be.
            </p>
          </div>

          <div className="form-grid">
            <label>
              Patient Name
              <input
                name="patientName"
                value={patientProfile.patientName}
                onChange={handleProfileChange}
                placeholder="Jordan Lee"
              />
            </label>
            <label>
              Age
              <input
                name="age"
                value={patientProfile.age}
                onChange={handleProfileChange}
                placeholder="47"
                type="number"
                min="0"
                max="120"
              />
            </label>
            <label className="full-width">
              Diagnosis / Condition
              <input
                name="diagnosis"
                value={patientProfile.diagnosis}
                onChange={handleProfileChange}
                placeholder="Left CVA with right hemiparesis"
              />
            </label>
            <label className="full-width">
              Primary Meaningful Occupations
              <textarea
                name="occupations"
                value={patientProfile.occupations}
                onChange={handleProfileChange}
                placeholder="Parent of 2 young kids, teaches first grade, enjoys gardening on weekends"
                rows={3}
              />
              <span className="field-hint">
                Be specific — these anchor every goal to what matters to the patient.
              </span>
            </label>
            <label className="full-width">
              Functional Deficits
              <textarea
                name="deficits"
                value={patientProfile.deficits}
                onChange={handleProfileChange}
                placeholder="Decreased standing tolerance, impaired bilateral coordination, reduced sequencing during ADLs"
                rows={3}
              />
            </label>
            <label className="full-width">
              Frame of Reference
              <select
                name="frameOfReference"
                value={patientProfile.frameOfReference}
                onChange={handleProfileChange}
              >
                {frameOptions.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </select>
              <span className="field-hint">
                {frameDescriptions[patientProfile.frameOfReference]}
              </span>
            </label>
          </div>

          <div className="action-row">
            <button
              className="primary-button"
              onClick={generateGoals}
              disabled={!canGenerateGoals || goalsLoading}
            >
              {goalsLoading ? (
                <span className="loading-state">
                  <span className="spinner" /> Generating goals...
                </span>
              ) : (
                "Generate Occupation-Based Goals →"
              )}
            </button>
            {!canGenerateGoals && (
              <p className="action-hint">Complete all fields to continue.</p>
            )}
          </div>
        </section>
      )}

      {/* Step 2 — Goal Generator */}
      {currentStep === 2 && (
        <section className="panel fade-in">
          <div className="section-header">
            <p>Step 2 of 3</p>
            <h2>Occupation-Based Goals</h2>
            <p className="section-sub">
              Goals are anchored to{" "}
              <strong>{patientProfile.patientName || "your patient"}'s</strong> meaningful
              occupations. Edit any goal before proceeding.
            </p>
          </div>

          <div className="goal-stack">
            {goals.map((goal, i) => (
              <div key={i} className="goal-card">
                <div className="goal-card-header">
                  <span className="goal-label">Goal {i + 1}</span>
                  {goals.length > 1 && (
                    <button
                      className="remove-goal"
                      onClick={() => removeGoal(i)}
                      aria-label={`Remove goal ${i + 1}`}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <textarea
                  value={goal}
                  onChange={(e) => updateGoal(i, e.target.value)}
                  placeholder="Edit this goal or type a new one..."
                  rows={3}
                />
              </div>
            ))}
          </div>

          <div className="button-row">
            <button className="secondary-button" onClick={addGoal}>
              + Add Goal
            </button>
            <div className="button-row-right">
              <button className="ghost-button" onClick={() => setCurrentStep(1)}>
                ← Back
              </button>
              <button
                className="primary-button"
                onClick={() => setCurrentStep(3)}
                disabled={!goals.some((g) => g.trim())}
              >
                Proceed to SOAP Note →
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Step 3 — SOAP Note */}
      {currentStep === 3 && (
        <section className="panel fade-in">
          <div className="section-header">
            <p>Step 3 of 3</p>
            <h2>SOAP Note Generator</h2>
            <p className="section-sub">
              Describe the session in plain language. The AI will structure it into a
              Medicare-compliant SOAP note and flag any documentation gaps.
            </p>
          </div>

          <label className="full-width">
            Session Summary
            <textarea
              className="session-box"
              value={sessionDescription}
              onChange={(e) => setSessionDescription(e.target.value)}
              placeholder="Describe what happened in the session — interventions used, patient's response, level of assistance required, any cues given, and any changes in function compared to last session."
              rows={6}
            />
            <span className="field-hint">
              Include assist levels (min/mod/max), specific tasks practiced, and patient's verbal/behavioral response.
            </span>
          </label>

          <div className="action-row">
            <button className="ghost-button" onClick={() => setCurrentStep(2)}>
              ← Back to Goals
            </button>
            <button
              className="primary-button"
              onClick={generateSoapNote}
              disabled={!canGenerateSoap || soapLoading}
            >
              {soapLoading ? (
                <span className="loading-state">
                  <span className="spinner" /> Generating SOAP note...
                </span>
              ) : (
                "Generate SOAP Note + Compliance Check →"
              )}
            </button>
          </div>
          {!canGenerateSoap && sessionDescription.trim().length > 0 && sessionDescription.trim().length <= 20 && (
            <p className="action-hint">Please describe the session in a bit more detail.</p>
          )}

          {/* Results */}
          {soapNote && (
            <div className="results-area fade-in">
              <div className="results-header">
                <h3>Results</h3>
                <div className="results-meta">
                  {flaggedCount > 0 ? (
                    <span className="badge badge-warn">
                      {flaggedCount} compliance {flaggedCount === 1 ? "flag" : "flags"}
                    </span>
                  ) : (
                    <span className="badge badge-pass">All checks passed</span>
                  )}
                  <CopyButton text={soapText} />
                </div>
              </div>

              <div className="results-grid">
                {/* SOAP Note */}
                <div className="soap-card">
                  <h3>Formatted SOAP Note</h3>
                  {["Subjective", "Objective", "Assessment", "Plan"].map((section) => (
                    <div key={section} className="soap-section">
                      <h4>{section}</h4>
                      <p>{soapNote[section] || "Not generated."}</p>
                    </div>
                  ))}
                </div>

                {/* Compliance Check */}
                <div className="compliance-card">
                  <h3>Compliance Check</h3>
                  <p className="compliance-intro">
                    Reviewing for Medicare Part B documentation standards.
                  </p>
                  <div className="compliance-list">
                    {complianceCheck.map((item) => (
                      <div key={item.issue} className={`compliance-item ${item.status}`}>
                        <div className="compliance-topline">
                          <strong>{item.issue}</strong>
                          <span className={`status-badge ${item.status}`}>
                            {item.status === "flagged" ? "⚠ Flagged" : "✓ Clear"}
                          </span>
                        </div>
                        <p className="compliance-guidance">{item.guidance}</p>
                        {item.suggestion && item.status === "flagged" && (
                          <div className="compliance-suggestion">
                            <span>Suggested fix:</span> {item.suggestion}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="results-footer">
                <button className="secondary-button" onClick={resetAll}>
                  Start new patient
                </button>
                <p className="disclaimer">
                  OccuNote AI assists with documentation. Always review generated content
                  for clinical accuracy before use.
                </p>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default App;
