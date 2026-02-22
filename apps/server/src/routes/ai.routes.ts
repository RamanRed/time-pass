import { Router, Request, Response } from "express";
import { GoogleGenAI } from "@google/genai";
import OpenAI, { toFile } from "openai";
import { execFile } from "child_process";
import { writeFile, readFile, unlink } from "fs/promises";
import { join } from "path";
import { tmpdir } from "os";
import { randomUUID } from "crypto";

const router: Router = Router();

// ── Fallback: Symptom → ICD-10 keyword map ──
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

function buildFallbackResponse(
  transcript: string | undefined,
  symptoms: string[] | undefined,
  vitals: Record<string, unknown> | undefined
) {
  const allSymptoms: string[] = symptoms ? [...symptoms] : [];
  if (transcript) {
    const lower = transcript.toLowerCase();
    for (const term of Object.keys(symptomIcdMap)) {
      if (lower.includes(term) && !allSymptoms.some((s) => s.toLowerCase().includes(term))) {
        allSymptoms.push(term.charAt(0).toUpperCase() + term.slice(1));
      }
    }
  }

  const icdSuggestions = matchIcdCodes(allSymptoms);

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

  return {
    cleanedSymptoms: allSymptoms,
    soap: { subjective, objective, assessment, plan },
    icdSuggestions,
  };
}

// POST /api/ai/analyze
router.post("/analyze", async (req: Request, res: Response): Promise<void> => {
  try {
    const { transcript, symptoms, vitals, previousSummary } = req.body;

    if (!transcript && (!symptoms || symptoms.length === 0)) {
      res.status(400).json({ message: "Provide transcript or symptoms" });
      return;
    }

    // If no Gemini key, use fallback
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      console.warn("GEMINI_API_KEY not set -using keyword-matching fallback");
      res.json(buildFallbackResponse(transcript, symptoms, vitals));
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey });

      // Build context for the prompt
      const symptomList = symptoms?.length ? `Reported symptoms: ${symptoms.join(", ")}` : "";
      const vitalsText = vitals
        ? `Vitals: ${[
          vitals.bloodPressure && `BP ${vitals.bloodPressure}`,
          vitals.heartRate && `HR ${vitals.heartRate} bpm`,
          vitals.temperature && `Temp ${vitals.temperature}°F`,
          vitals.oxygenSat && `SpO2 ${vitals.oxygenSat}%`,
          vitals.bloodGlucose && `Blood Glucose ${vitals.bloodGlucose} mg/dL`,
        ]
          .filter(Boolean)
          .join(", ")}`
        : "";

      const previousSummaryText = previousSummary
        ? `\nPATIENT HISTORY (from previous consultations):\n${previousSummary}\n`
        : "";

      const prompt = `You are a medical AI assistant helping a doctor generate clinical documentation.

Given the following consultation data, generate a SOAP note, suggest relevant ICD-10 codes, and extract a clean list of symptoms.
${previousSummaryText}
CONSULTATION TRANSCRIPT:
${transcript || "Not provided"}

${symptomList}
${vitalsText}

Respond ONLY with valid JSON in this exact format (no markdown, no code fences):
{
  "cleanedSymptoms": [
    "symptom 1",
    "symptom 2"
  ],
  "soap": {
    "subjective": "Patient's reported symptoms, history of present illness, and relevant details from the transcript",
    "objective": "Clinical findings from vitals and any examination findings mentioned in the transcript",
    "assessment": "Differential diagnoses based on the symptoms, vitals, and clinical context",
    "plan": "Recommended treatment plan, investigations, medications, and follow-up"
  },
  "icdSuggestions": [
    { "code": "ICD-10 code", "description": "Description of the condition" }
  ]
}

Requirements:
- If patient history is provided, use it to inform the assessment and plan (e.g., note recurring conditions, adjust differentials based on known history, reference ongoing treatments)
- cleanedSymptoms: Extract ALL symptoms mentioned in both the symptoms list AND the transcript, then:
  * Remove duplicates and irrelevant non-symptom text
  * Fix spelling mistakes
  * Keep the patient's own simple words (e.g. "headache" stays "headache", "stomach pain" stays "stomach pain")
  * Do NOT convert to medical jargon
  * Use proper capitalization (title case)
  * Keep each symptom concise (1-4 words)
  * Return only actual symptoms, no diagnosis or unrelated info
- Use professional medical language appropriate for clinical documentation
- The subjective section should summarize what the patient reported
- The objective section should include the vitals data provided and any physical findings mentioned
- The assessment should list differential diagnoses in order of likelihood
- The plan should be specific and actionable with numbered steps
- Suggest 2-5 relevant ICD-10 codes that match the clinical picture
- Use only valid, real ICD-10-CM codes
- Return ONLY the JSON object, no other text`;

      const ANALYZE_MODELS = ["gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-1.5-flash"];
      let text: string | undefined;

      for (const model of ANALYZE_MODELS) {
        try {
          const response = await ai.models.generateContent({ model, contents: prompt });
          text = response.text?.trim();
          break;
        } catch (err: any) {
          if (err?.status === 429) {
            console.warn(`Analyze: ${model} rate-limited, trying next model...`);
            continue;
          }
          throw err;
        }
      }

      if (!text) {
        throw new Error("Empty response from Gemini (all models)");
      }

      // Parse JSON -strip markdown fences if present
      const jsonStr = text.replace(/^```(?:json)?\s*/, "").replace(/\s*```$/, "");
      const parsed = JSON.parse(jsonStr);

      // Validate the shape
      if (!parsed.soap || !parsed.soap.subjective) {
        throw new Error("Invalid response structure from Gemini");
      }

      // If Gemini returned no ICD codes, fallback to keyword matching
      if (!parsed.icdSuggestions || parsed.icdSuggestions.length === 0) {
        const allSymptoms: string[] = symptoms || [];
        if (transcript) {
          const lower = transcript.toLowerCase();
          for (const term of Object.keys(symptomIcdMap)) {
            if (lower.includes(term) && !allSymptoms.some((s: string) => s.toLowerCase().includes(term))) {
              allSymptoms.push(term);
            }
          }
        }
        parsed.icdSuggestions = matchIcdCodes(allSymptoms);
      }

      res.json({
        cleanedSymptoms: parsed.cleanedSymptoms || [],
        soap: parsed.soap,
        icdSuggestions: parsed.icdSuggestions,
      });
    } catch (geminiError) {
      console.error("Gemini API error, falling back to keyword matching:", geminiError);
      res.json(buildFallbackResponse(transcript, symptoms, vitals));
    }
  } catch (error) {
    console.error("AI analyze error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// POST /api/ai/summarize — generate a plain-language patient summary from SOAP + ICD
router.post("/summarize", async (req: Request, res: Response): Promise<void> => {
  try {
    const { soap, icdCodes, symptoms, patientName } = req.body;

    if (!soap) {
      res.status(400).json({ message: "SOAP notes are required" });
      return;
    }

    const apiKey = process.env.GEMINI_API_KEY;

    // Fallback if no API key
    if (!apiKey) {
      const parts: string[] = [];
      if (soap.assessment) parts.push(soap.assessment);
      if (soap.plan) parts.push(`Plan: ${soap.plan}`);
      res.json({ summary: parts.join("\n\n") || "Consultation completed." });
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey });

      const icdText = icdCodes?.length
        ? `ICD-10 Codes: ${icdCodes.map((c: { code: string; description: string }) => `${c.code} – ${c.description}`).join(", ")}`
        : "";

      const symptomsText = symptoms?.length
        ? `Symptoms: ${symptoms.join(", ")}`
        : "";

      const prompt = `You are a medical assistant. Based on the following clinical notes, generate a clear, plain-language patient summary that a doctor can quickly review before finalizing. The summary should be easy for other healthcare providers to understand.

${patientName ? `Patient: ${patientName}` : ""}
${symptomsText}

SOAP Notes:
- Subjective: ${soap.subjective || "N/A"}
- Objective: ${soap.objective || "N/A"}
- Assessment: ${soap.assessment || "N/A"}
- Plan: ${soap.plan || "N/A"}

${icdText}

Write a concise summary (3-6 sentences) covering:
1. Chief complaint and key symptoms
2. Key findings
3. Diagnosis/assessment
4. Treatment plan and next steps

Respond with ONLY the summary text, no JSON, no markdown headers, no labels.`;

      const MODELS = ["gemini-2.0-flash", "gemini-2.0-flash-lite", "gemini-1.5-flash"];
      let text: string | undefined;

      for (const model of MODELS) {
        try {
          const response = await ai.models.generateContent({ model, contents: prompt });
          text = response.text?.trim();
          break;
        } catch (err: any) {
          if (err?.status === 429) {
            console.warn(`Summarize: ${model} rate-limited, trying next...`);
            continue;
          }
          throw err;
        }
      }

      if (!text) {
        throw new Error("Empty response from Gemini");
      }

      res.json({ summary: text });
    } catch (geminiError) {
      console.error("Gemini summarize error, using fallback:", geminiError);
      const parts: string[] = [];
      if (soap.assessment) parts.push(soap.assessment);
      if (soap.plan) parts.push(`Plan: ${soap.plan}`);
      res.json({ summary: parts.join("\n\n") || "Consultation completed." });
    }
  } catch (error) {
    console.error("AI summarize error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
});

// POST /api/ai/transcribe -transcribe audio using OpenAI Whisper
router.post("/transcribe", async (req: Request, res: Response): Promise<void> => {
  try {
    const { audio, mimeType } = req.body;

    if (!audio) {
      res.status(400).json({ message: "No audio data provided" });
      return;
    }

    const apiKey = process.env.OPENAI_API_SPEECH_KEY;
    if (!apiKey) {
      res.status(503).json({ message: "OPENAI_API_SPEECH_KEY not configured" });
      return;
    }

    // Decode base64 to binary buffer
    const audioBuffer = Buffer.from(audio, "base64");

    // Convert webm/ogg to WAV using ffmpeg for reliable Whisper ingestion
    const id = randomUUID();
    const inputPath = join(tmpdir(), `stt-${id}.webm`);
    const outputPath = join(tmpdir(), `stt-${id}.wav`);

    await writeFile(inputPath, audioBuffer);

    const wavBuffer: Buffer = await new Promise((resolve, reject) => {
      execFile(
        "ffmpeg",
        ["-i", inputPath, "-ar", "16000", "-ac", "1", "-f", "wav", outputPath, "-y"],
        { timeout: 10000 },
        async (err) => {
          // Cleanup input file
          unlink(inputPath).catch(() => { });
          if (err) {
            unlink(outputPath).catch(() => { });
            reject(err);
            return;
          }
          try {
            const wav = await readFile(outputPath);
            unlink(outputPath).catch(() => { });
            resolve(wav);
          } catch (readErr) {
            reject(readErr);
          }
        }
      );
    });

    const openai = new OpenAI({ apiKey });

    const file = await toFile(wavBuffer, `audio-${id}.wav`, { type: "audio/wav" });

    const transcription = await openai.audio.transcriptions.create({
      file,
      model: "gpt-4o-mini-transcribe",
      language: "en",
    });

    res.json({ text: transcription.text?.trim() || "" });
  } catch (error: any) {
    console.error("Transcribe error:", error);

    if (error?.status === 429) {
      res.status(429).json({ message: "Rate limited, please wait" });
      return;
    }

    res.status(500).json({ message: "Transcription failed" });
  }
});

export default router;
