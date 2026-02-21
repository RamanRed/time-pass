import { Router, Request, Response } from "express";

const router: Router = Router();

// Symptom → ICD-10 mapping for smart mock
const symptomIcdMap: Record<string, { code: string; description: string }[]> = {
  headache: [{ code: "R51", description: "Headache" }],
  "chest pain": [
    { code: "R07.9", description: "Chest pain, unspecified" },
    { code: "I20.9", description: "Angina pectoris, unspecified" },
  ],
  fever: [{ code: "R50.9", description: "Fever, unspecified" }],
  cough: [{ code: "R05", description: "Cough" }],
  "sore throat": [{ code: "J02.9", description: "Acute pharyngitis, unspecified" }],
  nausea: [{ code: "R11.0", description: "Nausea" }],
  vomiting: [{ code: "R11.1", description: "Vomiting" }],
  dizziness: [{ code: "R42", description: "Dizziness and giddiness" }],
  fatigue: [{ code: "R53.83", description: "Other fatigue" }],
  "abdominal pain": [
    { code: "R10.9", description: "Unspecified abdominal pain" },
  ],
  "back pain": [{ code: "M54.5", description: "Low back pain" }],
  "shortness of breath": [
    { code: "R06.02", description: "Shortness of breath" },
  ],
  "runny nose": [
    { code: "J00", description: "Acute nasopharyngitis (common cold)" },
  ],
  "loss of appetite": [{ code: "R63.0", description: "Anorexia" }],
  "knee pain": [{ code: "M25.569", description: "Pain in unspecified knee" }],
  sweating: [{ code: "R61", description: "Generalized hyperhidrosis" }],
  stiffness: [{ code: "M25.60", description: "Stiffness of unspecified joint" }],
};

function matchIcdCodes(symptoms: string[]): { code: string; description: string }[] {
  const matched = new Map<string, { code: string; description: string }>();
  for (const symptom of symptoms) {
    const key = symptom.toLowerCase().trim();
    for (const [term, codes] of Object.entries(symptomIcdMap)) {
      if (key.includes(term) || term.includes(key)) {
        for (const c of codes) {
          matched.set(c.code, c);
        }
      }
    }
  }
  return Array.from(matched.values());
}

// POST /api/ai/analyze
router.post("/analyze", async (req: Request, res: Response): Promise<void> => {
  try {
    const { transcript, symptoms, vitals } = req.body;

    if (!transcript && (!symptoms || symptoms.length === 0)) {
      res.status(400).json({ message: "Provide transcript or symptoms" });
      return;
    }

    // Extract symptoms from transcript if not provided
    const allSymptoms: string[] = symptoms || [];
    if (transcript) {
      const lower = transcript.toLowerCase();
      for (const term of Object.keys(symptomIcdMap)) {
        if (lower.includes(term) && !allSymptoms.some((s: string) => s.toLowerCase().includes(term))) {
          allSymptoms.push(term.charAt(0).toUpperCase() + term.slice(1));
        }
      }
    }

    const icdSuggestions = matchIcdCodes(allSymptoms);

    // Build SOAP from transcript + vitals
    const subjective = transcript
      ? `Patient reports: ${allSymptoms.join(", ") || "symptoms as described"}. ${transcript}`
      : `Patient presents with: ${allSymptoms.join(", ")}.`;

    const objectiveParts: string[] = [];
    if (vitals) {
      if (vitals.bloodPressure) objectiveParts.push(`BP ${vitals.bloodPressure}`);
      if (vitals.heartRate) objectiveParts.push(`HR ${vitals.heartRate} bpm`);
      if (vitals.temperature) objectiveParts.push(`Temp ${vitals.temperature}°F`);
      if (vitals.oxygenSat) objectiveParts.push(`SpO2 ${vitals.oxygenSat}%`);
      if (vitals.bloodGlucose) objectiveParts.push(`Blood Glucose ${vitals.bloodGlucose} mg/dL`);
    }
    const objective = objectiveParts.length > 0
      ? `Vitals: ${objectiveParts.join(", ")}. Physical examination findings pending.`
      : "Physical examination and vitals assessment pending.";

    const assessment = icdSuggestions.length > 0
      ? `Differential diagnoses include: ${icdSuggestions.map((c) => `${c.description} (${c.code})`).join("; ")}. Further evaluation recommended.`
      : "Assessment pending further clinical evaluation and diagnostic workup.";

    const plan = "1. Complete physical examination\n2. Order relevant investigations as indicated\n3. Initiate symptomatic treatment\n4. Follow up as clinically appropriate";

    res.json({
      soap: {
        subjective,
        objective,
        assessment,
        plan,
      },
      icdSuggestions,
    });
  } catch (error) {
    console.error("AI analyze error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
