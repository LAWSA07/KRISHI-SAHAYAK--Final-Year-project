/**
 * API client — all calls go to FastAPI backend.
 * When backend is unreachable, crop options return fallbacks; other calls throw a clear error.
 */

const BASE = "/api";

const FALLBACK_SOIL_TYPES = ["Black", "Clayey", "Loamy", "Red", "Sandy"];
const FALLBACK_VARIETIES = ["Basmati", "IR64", "Local", "Other"];

export const BACKEND_NOT_RUNNING_MESSAGE =
  "Backend is not running. Start it: cd backend && uvicorn app.main:app --reload --port 8000";

function isNetworkError(e: unknown): boolean {
  if (e instanceof TypeError && e.message === "Failed to fetch") return true;
  const msg = String(e);
  return msg.includes("ECONNREFUSED") || msg.includes("NetworkError") || msg.includes("Failed to fetch");
}

export async function getCropOptions(): Promise<{ soil_types: string[]; varieties: string[] }> {
  try {
    const r = await fetch(`${BASE}/crop/options`);
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  } catch (e) {
    if (isNetworkError(e)) return { soil_types: FALLBACK_SOIL_TYPES, varieties: FALLBACK_VARIETIES };
    throw e;
  }
}

export interface CropRecommendationInput {
  Nitrogen: number;
  Phosphorus: number;
  Potassium: number;
  Temperature: number;
  Humidity: number;
  pH_Value: number;
  Rainfall: number;
  Soil_Type: string;
  Variety: string;
}

export interface CropRecommendationOutput {
  crop: string;
  confidence: number;
  explanation?: string;
  action_plan?: string[];
  warnings?: string[];
}

export async function recommendCrop(body: CropRecommendationInput): Promise<CropRecommendationOutput> {
  try {
    const r = await fetch(`${BASE}/crop/recommend`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  } catch (e) {
    if (isNetworkError(e)) throw new Error(BACKEND_NOT_RUNNING_MESSAGE);
    throw e;
  }
}

export interface CropFromCsvRowResult {
  row_index: number;
  device_id?: string | null;
  timestamp?: string | null;
  input: CropRecommendationInput;
  crop: string;
  confidence: number;
  explanation?: string | null;
  action_plan?: string[] | null;
  warnings?: string[] | null;
}

export interface CropFromCsvResponse {
  rows_processed: number;
  results: CropFromCsvRowResult[];
  /** LLM-generated summary of all CSV crop recommendations. */
  summary?: string;
}

export async function processCropCsv(file: File, maxRows?: number): Promise<CropFromCsvResponse> {
  try {
    const form = new FormData();
    form.append("file", file);
    const r = await fetch(`${BASE}/crop/from-csv?max_rows=${maxRows ?? 50}`, {
      method: "POST",
      body: form,
    });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  } catch (e) {
    if (isNetworkError(e)) throw new Error(BACKEND_NOT_RUNNING_MESSAGE);
    throw e;
  }
}

/** Opens sample IoT CSV download in same tab (backend returns attachment). */
export function getSampleIotCsvUrl(rows?: number): string {
  return `${BASE}/crop/sample-iot-csv?rows=${rows ?? 10}`;
}

export interface DiseaseDetectionOutput {
  disease: string;
  confidence: number;
  explanation?: string;
  treatment?: string[];
  prevention?: string[];
  warnings?: string[];
}

export async function detectDisease(file: File): Promise<DiseaseDetectionOutput> {
  try {
    const form = new FormData();
    form.append("file", file);
    const r = await fetch(`${BASE}/disease/detect`, { method: "POST", body: form });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  } catch (e) {
    if (isNetworkError(e)) throw new Error(BACKEND_NOT_RUNNING_MESSAGE);
    throw e;
  }
}

export interface AskAIRequest {
  text: string;
  /** Optional free-text location (village, district, state, PIN). */
  location_text?: string;
  /** Optional GPS coordinates for real-time weather (Open-Meteo). */
  lat?: number;
  lon?: number;
}

export async function askAI(body: AskAIRequest): Promise<{ answer: string; retrieved: number }> {
  try {
    const r = await fetch(`${BASE}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  } catch (e) {
    if (isNetworkError(e)) throw new Error(BACKEND_NOT_RUNNING_MESSAGE);
    throw e;
  }
}

export interface VoiceAskResult {
  answer: string;
  transcript: string;
  language_code: string;
}

export async function askVoiceAI(audioBlob: Blob): Promise<VoiceAskResult> {
  try {
    const form = new FormData();
    form.append("file", audioBlob, "voice.webm");
    const r = await fetch(`${BASE}/voice/ask`, { method: "POST", body: form });
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  } catch (e) {
    if (isNetworkError(e)) throw new Error(BACKEND_NOT_RUNNING_MESSAGE);
    throw e;
  }
}

export async function health(): Promise<{ status: string }> {
  const r = await fetch(`${BASE}/health`);
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

// --- Weather (Open-Meteo) ---

export interface WeatherSnapshot {
  time?: string;
  temperature_c?: number;
  humidity_pct?: number;
  rain_mm?: number;
  wind_speed_10m_ms?: number;
}

export interface WeatherResponse {
  lat: number;
  lon: number;
  current: WeatherSnapshot;
}

export async function getWeather(params: { lat: number; lon: number }): Promise<WeatherResponse> {
  try {
    const sp = new URLSearchParams();
    sp.set("lat", String(params.lat));
    sp.set("lon", String(params.lon));
    const r = await fetch(`${BASE}/weather?${sp.toString()}`);
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  } catch (e) {
    if (isNetworkError(e)) throw new Error(BACKEND_NOT_RUNNING_MESSAGE);
    throw e;
  }
}

// --- Crop prices (live mandi prices) ---

export interface CropPriceEntry {
  crop_name: string;
  min_price: number;
  max_price: number;
  modal_price: number;
  market_name: string;
  district: string;
  state: string;
  price_date: string;
  unit: string;
}

export interface CropPricesResponse {
  success: boolean;
  data: CropPriceEntry[];
  count: number;
  state: string;
  district?: string | null;
  crop_name?: string | null;
  fetched_at: string;
  message?: string | null;
  /** Data source: datagov, agmarknet, or mock */
  source?: string | null;
}

export async function getCropPrices(params: {
  state: string;
  district?: string;
  crop_name?: string;
  price_date?: string;
}): Promise<CropPricesResponse> {
  try {
    const sp = new URLSearchParams();
    sp.set("state", params.state);
    if (params.district) sp.set("district", params.district);
    if (params.crop_name) sp.set("crop_name", params.crop_name);
    if (params.price_date) sp.set("price_date", params.price_date);
    const r = await fetch(`${BASE}/crop-prices?${sp}`);
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  } catch (e) {
    if (isNetworkError(e)) throw new Error(BACKEND_NOT_RUNNING_MESSAGE);
    throw e;
  }
}

export async function getCropPriceStates(): Promise<{ states: string[]; count: number }> {
  try {
    const r = await fetch(`${BASE}/crop-prices/states`);
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  } catch (e) {
    if (isNetworkError(e)) return { states: [], count: 0 };
    throw e;
  }
}

export async function getCropPriceDistricts(
  state: string
): Promise<{ state: string; districts: string[]; count: number }> {
  try {
    const r = await fetch(`${BASE}/crop-prices/districts?state=${encodeURIComponent(state)}`);
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  } catch (e) {
    if (isNetworkError(e)) return { state, districts: [], count: 0 };
    throw e;
  }
}

export async function getCropPriceCrops(): Promise<{ crops: string[]; count: number }> {
  try {
    const r = await fetch(`${BASE}/crop-prices/crops`);
    if (!r.ok) throw new Error(await r.text());
    return r.json();
  } catch (e) {
    if (isNetworkError(e)) return { crops: [], count: 0 };
    throw e;
  }
}

// --- Farmer summary (from MongoDB: advisories, ask history, mandi logs) ---

export interface FarmerSummaryData {
  advisories: Array<{ id?: string; type?: string; summary?: string; created_at?: string; crop?: unknown; disease?: unknown; input?: unknown }>;
  ask_history: Array<{ id?: string; query?: string; answer?: string; language_code?: string; created_at?: string }>;
  mandi_price_logs: Array<{ id?: string; state?: string; district?: string; crop_name?: string; source?: string; count?: number; data?: unknown[]; created_at?: string }>;
  /** True if backend is connected to MongoDB; when false, data is not saved or shown. */
  mongodb_connected?: boolean;
}

export async function getFarmerSummary(params?: { advisories_limit?: number; ask_limit?: number; mandi_limit?: number }): Promise<FarmerSummaryData> {
  const sp = new URLSearchParams();
  if (params?.advisories_limit != null) sp.set("advisories_limit", String(params.advisories_limit));
  if (params?.ask_limit != null) sp.set("ask_limit", String(params.ask_limit));
  if (params?.mandi_limit != null) sp.set("mandi_limit", String(params.mandi_limit));
  const q = sp.toString();
  const r = await fetch(`${BASE}/farmer-summary${q ? `?${q}` : ""}`);
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

export async function generateFarmerSummary(): Promise<{ data: FarmerSummaryData; summary: string }> {
  const r = await fetch(`${BASE}/farmer-summary/generate`, { method: "POST" });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

// --- Agent tasks (smart assistant) ---

export interface AgentTask {
  id?: string;
  title: string;
  description: string;
  priority?: "low" | "medium" | "high";
  status?: string;
  due_days?: number | null;
  created_at?: string;
  source?: string;
}

export async function getAgentTasks(): Promise<{ tasks: AgentTask[] }> {
  const r = await fetch(`${BASE}/agent/tasks`);
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

export async function planAgentTasks(): Promise<{ created: number; tasks: AgentTask[] }> {
  const r = await fetch(`${BASE}/agent/plan`, { method: "POST" });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}
