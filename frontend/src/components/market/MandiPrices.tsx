import { useState, useEffect } from "react";
import {
  getCropPrices,
  getCropPriceStates,
  getCropPriceDistricts,
  getCropPriceCrops,
  type CropPriceEntry,
} from "../../api/client";
import { Card, CardTitle, CardContent } from "../ui/Card";
import { Button } from "../ui/Button";
import { Input, Label, Select, FormGroup } from "../ui/Form";

type DataSource = "datagov" | "agmarknet" | "mock" | null;

function mapSource(source: string | null | undefined): DataSource {
  if (!source) return null;
  const s = (source || "").toLowerCase();
  if (s === "datagov") return "datagov";
  if (s === "agmarknet") return "agmarknet";
  if (s === "mock") return "mock";
  return null;
}

export function MandiPrices() {
  const [states, setStates] = useState<string[]>([]);
  const [districts, setDistricts] = useState<string[]>([]);
  const [crops, setCrops] = useState<string[]>([]);

  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [cropMode, setCropMode] = useState<"select" | "custom">("select");
  const [cropSelect, setCropSelect] = useState("");
  const [cropCustom, setCropCustom] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<CropPriceEntry[]>([]);
  const [dataSource, setDataSource] = useState<DataSource>(null);

  useEffect(() => {
    getCropPriceStates().then((r) => setStates(r.states || []));
    getCropPriceCrops().then((r) => setCrops(r.crops || []));
  }, []);

  useEffect(() => {
    if (state) {
      getCropPriceDistricts(state).then((r) => {
        setDistricts(r.districts || []);
        setDistrict("");
      });
    } else {
      setDistricts([]);
      setDistrict("");
    }
  }, [state]);

  const handleFetch = async () => {
    if (!state.trim()) {
      setError("Please select a state (required).");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const cropName = cropMode === "custom" ? cropCustom.trim() : cropSelect;
      const res = await getCropPrices({
        state: state.trim(),
        district: district.trim() || undefined,
        crop_name: cropName || undefined,
      });

      if (res.success) {
        setData(res.data);
        setDataSource(mapSource(res.source));
      } else {
        setData([]);
        setDataSource(null);
        setError(res.message || "No data found.");
      }
    } catch (e) {
      setData([]);
      setDataSource(null);
      setError(e instanceof Error ? e.message : "Failed to fetch prices.");
    } finally {
      setLoading(false);
    }
  };

  const cropName = cropMode === "custom" ? cropCustom : cropSelect;

  return (
    <Card variant="glass" className="p-4 lg:col-span-2" id="mandi">
      <CardTitle className="mb-2 flex items-center gap-2">
        <span className="mono-icon" aria-hidden>📊</span>
        Live Mandi Prices
      </CardTitle>
      <CardContent className="space-y-4">
        <p className="text-small text-surface-muted">
          Get current daily mandi prices from data.gov.in and AGMARKNET. Select <strong>State</strong> (required), then optionally filter by <strong>District</strong> and <strong>Crop</strong>.
        </p>

        <div className="rounded-card border border-glass-border bg-white/5 p-4 space-y-4">
          <h4 className="text-small font-semibold text-surface-base">Inputs</h4>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <FormGroup>
              <Label htmlFor="mandi-state">
                State <span className="text-red-400">*</span>
              </Label>
              <Select
                id="mandi-state"
                value={state}
                onChange={(e) => setState(e.target.value)}
                required
                aria-describedby="mandi-state-hint"
              >
                <option value="">Select state</option>
                {states.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </Select>
              <p id="mandi-state-hint" className="text-xs text-surface-muted mt-1">
                Required — any Indian state/UT
              </p>
            </FormGroup>

            <FormGroup>
              <Label htmlFor="mandi-district">District</Label>
              <Select
                id="mandi-district"
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                disabled={!state}
                aria-describedby="mandi-district-hint"
              >
                <option value="">All districts</option>
                {districts.map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </Select>
              <p id="mandi-district-hint" className="text-xs text-surface-muted mt-1">
                Optional — narrow by district
              </p>
            </FormGroup>

            <FormGroup>
              <Label>Crop</Label>
              <div className="flex gap-2 mb-1.5">
                <button
                  type="button"
                  onClick={() => setCropMode("select")}
                  className={`rounded-card border px-3 py-2 text-small transition-colors ${
                    cropMode === "select"
                      ? "border-accent bg-accent/20 text-accent"
                      : "border-glass-border text-surface-muted hover:bg-glass"
                  }`}
                >
                  Predefined
                </button>
                <button
                  type="button"
                  onClick={() => setCropMode("custom")}
                  className={`rounded-card border px-3 py-2 text-small transition-colors ${
                    cropMode === "custom"
                      ? "border-accent bg-accent/20 text-accent"
                      : "border-glass-border text-surface-muted hover:bg-glass"
                  }`}
                >
                  Custom
                </button>
              </div>
              {cropMode === "select" ? (
                <Select
                  value={cropSelect}
                  onChange={(e) => setCropSelect(e.target.value)}
                  aria-describedby="mandi-crop-hint"
                >
                  <option value="">All crops</option>
                  {crops.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  type="text"
                  placeholder="e.g. Banana, Coconut Oil, Brinjal, Rice, Onion"
                  value={cropCustom}
                  onChange={(e) => setCropCustom(e.target.value)}
                  aria-describedby="mandi-crop-hint"
                />
              )}
              <p id="mandi-crop-hint" className="text-xs text-surface-muted mt-1">
                Optional — any crop/commodity name
              </p>
            </FormGroup>

            <FormGroup className="flex flex-col justify-end">
              <Button onClick={handleFetch} loading={loading} disabled={!state.trim()}>
                Fetch Prices
              </Button>
            </FormGroup>
          </div>
        </div>

        {error && (
          <div className="rounded-card border border-red-500/50 bg-red-500/10 px-4 py-2 text-small text-red-300" role="alert">
            {error}
          </div>
        )}

        {data.length > 0 && (
          <div className="overflow-x-auto rounded-card border border-glass-border">
            <table className="w-full text-left text-small">
              <thead>
                <tr className="border-b border-glass-border bg-white/5">
                  <th className="px-4 py-3 font-semibold text-surface-base">Crop</th>
                  <th className="px-4 py-3 font-semibold text-surface-base">Mandi</th>
                  <th className="px-4 py-3 font-semibold text-surface-base">District</th>
                  <th className="px-4 py-3 font-semibold text-surface-base">Min ₹/Quintal</th>
                  <th className="px-4 py-3 font-semibold text-surface-base">Max ₹/Quintal</th>
                  <th className="px-4 py-3 font-semibold text-surface-base">Modal ₹/Quintal</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row, i) => (
                  <tr key={i} className="border-b border-glass-border/50 last:border-0">
                    <td className="px-4 py-2.5 font-medium text-surface-base">{row.crop_name}</td>
                    <td className="px-4 py-2.5 text-surface-muted">{row.market_name}</td>
                    <td className="px-4 py-2.5 text-surface-muted">{row.district}</td>
                    <td className="px-4 py-2.5">{row.min_price.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-2.5">{row.max_price.toLocaleString("en-IN")}</td>
                    <td className="px-4 py-2.5 font-medium text-emerald-400">
                      {row.modal_price.toLocaleString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="border-t border-glass-border bg-white/5 px-4 py-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-surface-muted">
                {data.length} entries · {state}
                {district && `, ${district}`}
                {cropName && `, ${cropName}`}
                {" · "}Prices per Quintal (100 kg)
              </span>
              {dataSource && (
                <span
                  className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium ${
                    dataSource === "datagov"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : dataSource === "agmarknet"
                      ? "bg-teal-500/20 text-teal-300"
                      : "bg-amber-500/20 text-amber-300"
                  }`}
                >
                  {dataSource === "datagov"
                    ? "data.gov.in"
                    : dataSource === "agmarknet"
                    ? "AGMARKNET"
                    : "Sample data"}
                </span>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
