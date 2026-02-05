import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Card, CardTitle, CardContent } from "../components/ui/Card";
import Button from "../components/ui/Button";
import { getFarmerSummary, generateFarmerSummary, type FarmerSummaryData } from "../api/client";
import { useToast } from "../components/ui/Toast";

function fetchSummary() {
  return getFarmerSummary();
}

export default function Summary() {
  const [data, setData] = useState<FarmerSummaryData | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [generating, setGenerating] = useState(false);
  const { addToast } = useToast();

  const loadData = () => {
    setLoading(true);
    fetchSummary()
      .then(setData)
      .catch((e) => {
        addToast(e instanceof Error ? e.message : "Failed to load summary data", "error");
        setData({ advisories: [], ask_history: [], mandi_price_logs: [], mongodb_connected: false });
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchSummary()
      .then((res) => {
        setData(res);
        addToast("Summary data refreshed", "success");
      })
      .catch((e) => addToast(e instanceof Error ? e.message : "Refresh failed", "error"))
      .finally(() => setRefreshing(false));
  };

  const handleGenerateSummary = () => {
    setGenerating(true);
    generateFarmerSummary()
      .then((res) => {
        setData(res.data);
        setSummary(res.summary);
        addToast("Summary generated", "success");
      })
      .catch((e) => addToast(e instanceof Error ? e.message : "Failed to generate summary", "error"))
      .finally(() => setGenerating(false));
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <h1 className="text-heading font-semibold mb-2">My Activity Summary</h1>
        <div className="animate-pulse space-y-4">
          <div className="h-32 rounded-glass bg-white/10" />
          <div className="h-48 rounded-glass bg-white/10" />
        </div>
      </div>
    );
  }

  const advisories = data?.advisories ?? [];
  const askHistory = data?.ask_history ?? [];
  const mandiLogs = data?.mandi_price_logs ?? [];
  const mongodbConnected = data?.mongodb_connected ?? false;
  const hasAny = advisories.length > 0 || askHistory.length > 0 || mandiLogs.length > 0;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-heading font-semibold mb-2">My Activity Summary</h1>
          <p className="text-body text-surface-muted">
            All your crop recommendations, disease advisories, Ask AI history, and mandi price lookups (from MongoDB). Generate a detailed written summary below.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={handleRefresh} loading={refreshing}>
          Refresh
        </Button>
      </div>

      {!mongodbConnected && (
        <div className="rounded-card border border-amber-500/50 bg-amber-500/10 p-4 mb-6 text-small text-amber-200" role="alert">
          <strong>MongoDB is not connected.</strong> Crop and disease results are not being saved to the database. Set <code className="bg-black/20 px-1 rounded">MONGODB_URI</code> in backend <code className="bg-black/20 px-1 rounded">.env</code> and restart the backend server. After that, use Crop Recommendation or Disease Detection again — then refresh this page to see your activity.
        </div>
      )}

      <Card variant="glass" className="p-4 mb-6">
        <CardTitle className="mb-3 flex items-center justify-between flex-wrap gap-2">
          <span>Detailed summary</span>
          <Button
            onClick={handleGenerateSummary}
            loading={generating}
            disabled={!hasAny}
            size="sm"
          >
            {summary ? "Regenerate summary" : "Generate detailed summary"}
          </Button>
        </CardTitle>
        <CardContent>
          {!hasAny && (
            <p className="text-small text-surface-muted mb-4">
              No activity data yet. Use <Link to="/crop" className="text-accent-dim hover:underline">Crop Recommendation</Link>,{" "}
              <Link to="/disease" className="text-accent-dim hover:underline">Disease Detection</Link>,{" "}
              <Link to="/ask" className="text-accent-dim hover:underline">Ask AI</Link>, or{" "}
              <Link to="/dashboard#mandi" className="text-accent-dim hover:underline">Mandi Prices</Link> to build your history.
            </p>
          )}
          {summary ? (
            <div className="rounded-card bg-white/5 border border-glass-border p-4 text-body text-surface-base whitespace-pre-wrap shadow-glass">
              {summary}
            </div>
          ) : hasAny && !generating && (
            <p className="text-small text-surface-muted">
              Click &quot;Generate detailed summary&quot; to create an AI-written summary of your soil/crop results, disease advisories, questions & answers, and mandi price lookups.
            </p>
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card variant="glass" className="p-4">
          <CardTitle className="mb-2">Crop & disease advisories</CardTitle>
          <CardContent>
            {advisories.length === 0 ? (
              <p className="text-small text-surface-muted">None yet.</p>
            ) : (
              <ul className="space-y-2 text-small">
                {advisories.slice(0, 10).map((a, i) => (
                  <li key={a.id ?? i} className="flex flex-col gap-0.5">
                    <span className="font-medium text-surface-base">{a.summary}</span>
                    <span className="text-surface-muted">{a.created_at?.slice(0, 10)} · {a.type}</span>
                  </li>
                ))}
                {advisories.length > 10 && (
                  <li className="text-surface-muted">+{advisories.length - 10} more</li>
                )}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card variant="glass" className="p-4">
          <CardTitle className="mb-2">Ask AI history</CardTitle>
          <CardContent>
            {askHistory.length === 0 ? (
              <p className="text-small text-surface-muted">None yet.</p>
            ) : (
              <ul className="space-y-2 text-small">
                {askHistory.slice(0, 10).map((a, i) => (
                  <li key={a.id ?? i} className="flex flex-col gap-0.5 border-b border-glass-border/50 pb-2 last:border-0">
                    <span className="text-surface-base"><strong>Q:</strong> {a.query?.slice(0, 80)}{(a.query?.length ?? 0) > 80 ? "…" : ""}</span>
                    <span className="text-surface-muted"><strong>A:</strong> {a.answer?.slice(0, 80)}{(a.answer?.length ?? 0) > 80 ? "…" : ""}</span>
                    <span className="text-xs text-surface-muted">{a.created_at?.slice(0, 10)}</span>
                  </li>
                ))}
                {askHistory.length > 10 && (
                  <li className="text-surface-muted">+{askHistory.length - 10} more</li>
                )}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card variant="glass" className="p-4">
          <CardTitle className="mb-2">Mandi price lookups (live)</CardTitle>
          <CardContent>
            {mandiLogs.length === 0 ? (
              <p className="text-small text-surface-muted">None yet. Only data.gov.in and AGMARKNET lookups are stored.</p>
            ) : (
              <ul className="space-y-2 text-small">
                {mandiLogs.slice(0, 10).map((m, i) => (
                  <li key={m.id ?? i} className="flex flex-col gap-0.5">
                    <span className="font-medium text-surface-base">{m.state}{m.district ? `, ${m.district}` : ""}{m.crop_name ? ` · ${m.crop_name}` : ""}</span>
                    <span className="text-surface-muted">{m.count} entries · {m.source} · {m.created_at?.slice(0, 10)}</span>
                  </li>
                ))}
                {mandiLogs.length > 10 && (
                  <li className="text-surface-muted">+{mandiLogs.length - 10} more</li>
                )}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
