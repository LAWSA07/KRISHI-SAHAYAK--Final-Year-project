import { useState, useMemo, useRef, useCallback } from "react";
import { Card, CardTitle, CardContent } from "../components/ui/Card";
import { CropResultSkeleton, FormSkeleton } from "../components/ui/Skeleton";
import { useCropOptions, useRecommendCrop } from "../hooks/useFarm";
import { FarmForm } from "../components/farm/FarmForm";
import Button from "../components/ui/Button";
import type { CropRecommendationInput, CropFromCsvRowResult } from "../api/client";
import { processCropCsv, getSampleIotCsvUrl } from "../lib/api";
import { useToast } from "../components/ui/Toast";
import { addCropAdvisory } from "../lib/advisoryLog";

const defaultInput: CropRecommendationInput = {
  Nitrogen: 85,
  Phosphorus: 40,
  Potassium: 60,
  Temperature: 26,
  Humidity: 80,
  pH_Value: 6.5,
  Rainfall: 200,
  Soil_Type: "Loamy",
  Variety: "Basmati",
};

export default function CropRecommend() {
  const [form, setForm] = useState<CropRecommendationInput>(defaultInput);
  const [csvResults, setCsvResults] = useState<CropFromCsvRowResult[] | null>(null);
  const [csvSummary, setCsvSummary] = useState<string | null>(null);
  const [csvLoading, setCsvLoading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { data: options, isLoading: optionsLoading } = useCropOptions();
  const recommend = useRecommendCrop();
  const { addToast } = useToast();

  const result = recommend.data;
  const soilTypes = options?.soil_types ?? ["Loamy", "Black", "Clayey", "Red", "Sandy"];
  const varieties = options?.varieties ?? ["Basmati", "IR64", "Local", "Other"];

  const validateField = useCallback((name: string, val: number): string | undefined => {
    const ranges: Record<string, [number, number]> = {
      Nitrogen: [0, 140],
      Phosphorus: [0, 145],
      Potassium: [0, 205],
      Temperature: [10, 45],
      Humidity: [0, 100],
      pH_Value: [3.5, 9.5],
      Rainfall: [0, 3000],
    };
    const [lo, hi] = ranges[name] ?? [-Infinity, Infinity];
    if (val < lo) return `Min ${lo}`;
    if (val > hi) return `Max ${hi}`;
    return undefined;
  }, []);

  const fields = useMemo(
    () => {
      const vals = form;
      return [
        { name: "Nitrogen", label: "Nitrogen (mg/kg)", type: "number" as const, value: vals.Nitrogen, onChange: (v: string | number) => setForm((f) => ({ ...f, Nitrogen: Number(v) })), min: 0, max: 140, hint: "0–140 mg/kg typical range", error: validateField("Nitrogen", vals.Nitrogen) },
        { name: "Phosphorus", label: "Phosphorus (mg/kg)", type: "number" as const, value: vals.Phosphorus, onChange: (v: string | number) => setForm((f) => ({ ...f, Phosphorus: Number(v) })), min: 0, max: 145, hint: "0–145 mg/kg typical range", error: validateField("Phosphorus", vals.Phosphorus) },
        { name: "Potassium", label: "Potassium (mg/kg)", type: "number" as const, value: vals.Potassium, onChange: (v: string | number) => setForm((f) => ({ ...f, Potassium: Number(v) })), min: 0, max: 205, hint: "0–205 mg/kg typical range", error: validateField("Potassium", vals.Potassium) },
        { name: "Temperature", label: "Temperature (°C)", type: "number" as const, value: vals.Temperature, onChange: (v: string | number) => setForm((f) => ({ ...f, Temperature: Number(v) })), min: 10, max: 45, hint: "10–45°C typical for crops", error: validateField("Temperature", vals.Temperature) },
        { name: "Humidity", label: "Humidity (%)", type: "number" as const, value: vals.Humidity, onChange: (v: string | number) => setForm((f) => ({ ...f, Humidity: Number(v) })), min: 0, max: 100, hint: "0–100%", error: validateField("Humidity", vals.Humidity) },
        { name: "pH_Value", label: "pH", type: "number" as const, value: vals.pH_Value, onChange: (v: string | number) => setForm((f) => ({ ...f, pH_Value: Number(v) })), min: 3.5, max: 9.5, step: 0.1, hint: "3.5–9.5 ideal for most crops", error: validateField("pH_Value", vals.pH_Value) },
        { name: "Rainfall", label: "Rainfall (mm)", type: "number" as const, value: vals.Rainfall, onChange: (v: string | number) => setForm((f) => ({ ...f, Rainfall: Number(v) })), min: 0, max: 3000, hint: "0–3000 mm annual", error: validateField("Rainfall", vals.Rainfall) },
        { name: "Soil_Type", label: "Soil type", type: "select" as const, value: vals.Soil_Type, onChange: (v: string | number) => setForm((f) => ({ ...f, Soil_Type: String(v) })), options: soilTypes.map((s) => ({ value: s, label: s })) },
        { name: "Variety", label: "Variety", type: "select" as const, value: vals.Variety, onChange: (v: string | number) => setForm((f) => ({ ...f, Variety: String(v) })), options: varieties.map((v) => ({ value: v, label: v })) },
      ];
    },
    [form, soilTypes, varieties, validateField]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    recommend.mutate(form, {
      onSuccess: (out) => {
        addCropAdvisory({
          crop: out.crop,
          confidence: out.confidence,
          explanation: out.explanation,
          action_plan: out.action_plan,
          warnings: out.warnings,
        });
      },
      onError: (err) => addToast(err instanceof Error ? err.message : "Request failed", "error"),
    });
  };

  const handleDownloadSample = () => {
    window.open(getSampleIotCsvUrl(10), "_blank");
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvLoading(true);
    setCsvResults(null);
    setCsvSummary(null);
    try {
      const res = await processCropCsv(file, 50);
      setCsvResults(res.results);
      setCsvSummary(res.summary ?? null);
      addToast(`Processed ${res.rows_processed} IoT rows`, "success");
    } catch (err) {
      addToast(err instanceof Error ? err.message : "CSV upload failed", "error");
    } finally {
      setCsvLoading(false);
      e.target.value = "";
    }
  };

  return (
    <>
      <h1 className="text-heading font-semibold mb-2">Crop Recommendation</h1>
      <p className="text-body text-surface-muted mb-6">
        Enter soil & weather (manual or IoT CSV). ML recommends best crop; AI explains and gives an action plan.
      </p>

      <Card variant="glass" className="p-6 mb-6">
        {optionsLoading ? (
          <FormSkeleton />
        ) : (
          <FarmForm
            fields={fields}
            onSubmit={handleSubmit}
            submitLabel="Get recommendation"
            loading={recommend.isPending}
            submitDisabled={fields.some((f) => f.error)}
          />
        )}
      </Card>

      <Card variant="glass" className="p-4 mb-6">
        <h3 className="text-small font-semibold text-surface-base mb-2">Or use IoT CSV</h3>
        <p className="text-small text-surface-muted mb-3">
          Upload a CSV with soil sensor columns (e.g. timestamp, farm_id, soil_nitrogen_mgkg, soil_phosphorus_mgkg, soil_potassium_mgkg, soil_ph, soil_moisture_pct, air_temperature_c, air_humidity_pct, rainfall_mm). Each row runs through the real crop ML model → RAG → LLM; you get per-row results plus an AI summary.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" variant="secondary" size="sm" onClick={handleDownloadSample}>
            Download sample IoT CSV
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv"
            className="hidden"
            onChange={handleCsvUpload}
          />
          <Button
            type="button"
            variant="secondary"
            size="sm"
            loading={csvLoading}
            disabled={csvLoading}
            onClick={() => fileInputRef.current?.click()}
          >
            {csvLoading ? "Processing…" : "Upload CSV"}
          </Button>
        </div>
      </Card>

      {recommend.isPending && <CropResultSkeleton />}

      {recommend.isError && (
        <Card variant="bordered" className="p-4 mb-4 border-red-500/50 text-red-400 text-small">
          {recommend.error instanceof Error ? recommend.error.message : "Request failed"}
        </Card>
      )}

      {!recommend.isPending && result && (
        <Card variant="strong" className="p-6 animate-slide-up">
          <CardTitle className="text-accent-dim mb-2">Recommended crop: {result.crop}</CardTitle>
          <CardContent className="mb-4">Confidence: {(result.confidence * 100).toFixed(0)}%</CardContent>
          {result.warnings && result.warnings.length > 0 && (
            <div className="mb-4 rounded-card bg-amber-500/10 border border-amber-500/30 p-3 text-small text-amber-200">
              {result.warnings.map((w, i) => <p key={i}><span className="mono-icon" aria-hidden>!</span> {w}</p>)}
            </div>
          )}
          {result.explanation && <p className="mb-4 text-body">{result.explanation}</p>}
          {result.action_plan && result.action_plan.length > 0 && (
            <div>
              <h4 className="text-small font-semibold text-surface-base mb-2">Action plan</h4>
              <ul className="list-disc list-inside space-y-1 text-body text-surface-muted">
                {result.action_plan.map((step, i) => <li key={i}>{step}</li>)}
              </ul>
            </div>
          )}
          {typeof window !== "undefined" && window.speechSynthesis && (
            <button
              type="button"
              onClick={() => {
                const pct = (result.confidence * 100).toFixed(0);
                const firstLine = result.explanation?.split(/[.!?]/)[0] || result.action_plan?.[0] || "";
                const summary = `Recommended crop: ${result.crop}. Confidence ${pct} percent. ${firstLine}`.trim();
                const u = new SpeechSynthesisUtterance(summary);
                u.lang = "en-IN";
                u.rate = 0.9;
                window.speechSynthesis.cancel();
                window.speechSynthesis.speak(u);
              }}
              className="mt-4 flex items-center gap-1.5 text-small text-accent-dim hover:text-accent focus:outline-none focus:ring-2 focus:ring-accent rounded px-2 py-1"
              title="Speak summary"
              aria-label="Speak answer summary"
            >
              <span className="mono-icon" aria-hidden>🔊</span> Speak summary
            </button>
          )}
        </Card>
      )}

      {csvResults && csvResults.length > 0 && (
        <Card variant="strong" className="p-6 mt-6">
          <h3 className="text-small font-semibold text-surface-base mb-4">IoT CSV results ({csvResults.length} rows)</h3>
          {csvSummary && (
            <div className="mb-6 rounded-card bg-accent/10 border border-accent/30 p-4 text-body text-surface-base">
              <h4 className="text-small font-semibold text-accent-dim mb-2">AI summary</h4>
              <p className="whitespace-pre-wrap">{csvSummary}</p>
            </div>
          )}
          <div className="space-y-4 max-h-[60vh] overflow-y-auto">
            {csvResults.map((row) => (
              <div key={row.row_index} className="rounded-card bg-white/5 p-4 border border-white/10">
                <div className="flex flex-wrap items-center gap-2 mb-2 text-small text-surface-muted">
                  {row.device_id && <span>Device: {row.device_id}</span>}
                  {row.timestamp && <span>• {row.timestamp}</span>}
                  <span>• Row {row.row_index}</span>
                </div>
                <p className="text-body font-medium text-accent-dim mb-1">Recommended: {row.crop} ({(row.confidence * 100).toFixed(0)}%)</p>
                {row.explanation && <p className="text-small text-surface-muted mb-2">{row.explanation}</p>}
                {row.action_plan && row.action_plan.length > 0 && (
                  <ul className="list-disc list-inside text-small text-surface-muted">
                    {row.action_plan.slice(0, 3).map((step, i) => <li key={i}>{step}</li>)}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}
    </>
  );
}
