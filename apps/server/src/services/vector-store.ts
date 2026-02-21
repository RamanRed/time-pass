/**
 * vector-store.ts — Step 2: Vector Store init, search, upload, and retrieval.
 * Ported from docs/main.py lines 214-698.
 */

import { createHash } from "crypto";
import { getOpenAIClient } from "../utils/openai-helpers.js";
import {
  VECTOR_STORE_NAME,
  MAX_VECTOR_RESULTS,
  MAX_FINAL_CANDIDATES,
  BETA,
  GAMMA,
} from "../utils/medical-prompts.js";
import { cacheGet } from "./session-store.js";
import { toFile } from "openai";

export interface DiseaseCandidate {
  disease_id: string;
  icd_10_code: string;
  disease_name: string;
  description: string;
  specialty: string;
  category: string;
  alternative_names: string[];
  symptoms: any[];
  treatments: any[];
  medications: any[];
  vector_score: number;
  composite_score: number;
  source: string;
  source_url: string;
  raw_doc: Record<string, any>;
  [key: string]: any;
}

// ─── Vector Store ID cache ───────────────────────────────────────────────────

let _vectorStoreId: string | null = process.env.OPENAI_VECTOR_STORE_ID || null;

export async function getVectorStoreId(): Promise<string> {
  if (_vectorStoreId) return _vectorStoreId;
  const client = getOpenAIClient();
  try {
    const list = await client.vectorStores.list({ limit: 100 });
    for (const vs of list.data) {
      if (vs.name === VECTOR_STORE_NAME) {
        _vectorStoreId = vs.id;
        console.log(`[vs] Found: ${VECTOR_STORE_NAME} (${vs.id})`);
        return vs.id;
      }
    }
  } catch (err) {
    console.warn(`[vs] List failed:`, err);
  }
  const vs = await client.vectorStores.create({ name: VECTOR_STORE_NAME });
  _vectorStoreId = vs.id;
  console.log(`[vs] Created: ${VECTOR_STORE_NAME} (${vs.id})`);
  return vs.id;
}

// ─── Search ──────────────────────────────────────────────────────────────────

export async function vectorStoreSearch(
  query: string,
  maxResults = 20,
): Promise<DiseaseCandidate[]> {
  const vsId = await getVectorStoreId();
  try {
    const results = await (getOpenAIClient().vectorStores as any).search(vsId, {
      query,
      max_num_results: maxResults,
    });
    const hits: DiseaseCandidate[] = [];
    for (const r of results.data) {
      const text = (r.content as any[])
        .filter((c: any) => c.text)
        .map((c: any) => c.text)
        .join("");
      let doc: Record<string, any>;
      try {
        doc = JSON.parse(text);
      } catch {
        doc = { raw_text: text };
      }
      hits.push({
        disease_id: r.file_id,
        icd_10_code: doc.icd_10_code ?? "",
        disease_name: doc.disease_name ?? "",
        description: doc.description ?? doc.confidence_note ?? "",
        specialty: doc.specialty ?? "",
        category: doc.category ?? "",
        alternative_names: doc.alternative_names ?? [],
        symptoms: doc.symptoms ?? [],
        treatments: doc.treatments ?? [],
        medications: doc.medications ?? [],
        vector_score: r.score,
        composite_score: 0,
        source: doc.source ?? "vector_store",
        source_url: doc.source_url ?? "",
        raw_doc: doc,
      });
    }
    console.log(`[vs] Search: ${hits.length} results for '${query.slice(0, 80)}'`);
    return hits;
  } catch (err) {
    console.warn("[vs] Search failed:", err);
    return [];
  }
}

// ─── Upload ──────────────────────────────────────────────────────────────────

export async function vectorStoreUpload(records: Record<string, any>[]): Promise<number> {
  if (!records.length) return 0;
  const client = getOpenAIClient();
  const vsId = await getVectorStoreId();
  let count = 0;
  for (const rec of records) {
    const icd = (rec.icd_10_code ?? "unknown") as string;
    const name = ((rec.disease_name ?? "unknown") as string).slice(0, 30).replace(/ /g, "_");
    const fname = `disease_${icd.replace(/\./g, "_")}_${name}.json`;
    const payload = Buffer.from(JSON.stringify(rec, null, 2), "utf-8");
    try {
      const file = await toFile(payload, fname, { type: "application/json" });
      const up = await client.files.create({ file, purpose: "assistants" });
      await client.vectorStores.files.create(vsId, { file_id: up.id });
      count++;
    } catch (err) {
      console.warn(`[vs] Upload failed ${fname}:`, err);
    }
  }
  console.log(`[vs] Uploaded ${count}/${records.length} records.`);
  return count;
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

const _SNOMED_SUFFIX = new RegExp(
  "\\s*\\((?:finding|disorder|disease|situation|observable entity|" +
    "morphologic abnormality|body structure|procedure|qualifier value|" +
    "symptom|event|clinical finding)\\)\\s*$",
  "i",
);

export function cleanSymptoms(raw: string[]): string[] {
  return raw
    .map((s) => s.replace(_SNOMED_SUFFIX, "").trim().toLowerCase())
    .filter(Boolean);
}

export function symptomHash(symptoms: string[]): string {
  const sorted = [...symptoms].map((s) => s.toLowerCase()).sort().join("|");
  return createHash("sha256").update(sorted).digest("hex").slice(0, 16);
}

function scoreHits(hits: DiseaseCandidate[]): DiseaseCandidate[] {
  const scored = hits.map((h) => ({
    ...h,
    composite_score: +(BETA * (h.vector_score ?? 0) + GAMMA).toFixed(4),
  }));
  scored.sort((a, b) => b.composite_score - a.composite_score);
  return scored.slice(0, MAX_FINAL_CANDIDATES);
}

// ─── Step 2: Retrieve from DB ────────────────────────────────────────────────

export async function runRetrieveFromDb(symptoms: string[]): Promise<DiseaseCandidate[]> {
  if (!symptoms.length) return [];

  const cacheKey = `retrieve:${symptomHash(symptoms)}`;
  const cached = cacheGet(cacheKey);
  if (cached && (cached as any).candidates) {
    console.log(`[step2] Cache hit: ${(cached as any).candidates.length} candidates.`);
    return (cached as any).candidates;
  }

  const query = symptoms.join("; ");
  const hits = await vectorStoreSearch(query, MAX_VECTOR_RESULTS);
  const candidates = scoreHits(hits);
  console.log(`[step2] VS: ${hits.length} hits → ${candidates.length} scored.`);
  return candidates;
}

// Re-export scoreHits for use by external-api-search
export { scoreHits };
