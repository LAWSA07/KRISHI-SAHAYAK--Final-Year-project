/**
 * Advisory log — past crop recommendations and disease detections.
 * Stored in localStorage; Phase 2: sync with backend.
 */

const STORAGE_KEY = "krishi_sahayak_advisory_log";
const MAX_ENTRIES = 100;

export type AdvisoryType = "crop" | "disease";

export interface CropAdvisoryData {
  crop: string;
  confidence: number;
  explanation?: string;
  action_plan?: string[];
  warnings?: string[];
}

export interface DiseaseAdvisoryData {
  disease: string;
  confidence: number;
  explanation?: string;
  treatment?: string[];
  prevention?: string[];
  warnings?: string[];
}

export interface AdvisoryEntry {
  id: string;
  type: AdvisoryType;
  at: string; // ISO date
  summary: string;
  actionTaken?: boolean;
  actionTakenAt?: string;
  crop?: CropAdvisoryData;
  disease?: DiseaseAdvisoryData;
}

function loadLog(): AdvisoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AdvisoryEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLog(entries: AdvisoryEntry[]): void {
  const trimmed = entries.slice(-MAX_ENTRIES);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmed));
}

export function getAdvisoryLog(): AdvisoryEntry[] {
  const log = loadLog();
  return log.sort((a, b) => {
    const tA = new Date(a.at).getTime();
    const tB = new Date(b.at).getTime();
    if (Number.isNaN(tA) && Number.isNaN(tB)) return 0;
    if (Number.isNaN(tA)) return 1;
    if (Number.isNaN(tB)) return -1;
    return tB - tA;
  });
}

export function getLatestAdvisory(): AdvisoryEntry | null {
  const log = getAdvisoryLog();
  return log[0] ?? null;
}

export function addCropAdvisory(data: CropAdvisoryData): AdvisoryEntry {
  const entry: AdvisoryEntry = {
    id: `crop-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    type: "crop",
    at: new Date().toISOString(),
    summary: `Recommended crop: ${data.crop} (${Math.round(data.confidence * 100)}% confidence)`,
    crop: data,
  };
  const log = loadLog();
  log.push(entry);
  saveLog(log);
  return entry;
}

export function addDiseaseAdvisory(data: DiseaseAdvisoryData): AdvisoryEntry {
  const entry: AdvisoryEntry = {
    id: `disease-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    type: "disease",
    at: new Date().toISOString(),
    summary: `Detected: ${data.disease} (${Math.round(data.confidence * 100)}% confidence)`,
    disease: data,
  };
  const log = loadLog();
  log.push(entry);
  saveLog(log);
  return entry;
}

export function markActionTaken(id: string): void {
  const log = loadLog();
  const idx = log.findIndex((e) => e.id === id);
  if (idx >= 0) {
    log[idx].actionTaken = true;
    log[idx].actionTakenAt = new Date().toISOString();
    saveLog(log);
  }
}

export function clearAdvisoryLog(): void {
  localStorage.removeItem(STORAGE_KEY);
}
