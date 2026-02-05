import { useState, useMemo, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Card, CardTitle, CardContent } from "../components/ui/Card";
import Button from "../components/ui/Button";
import {
  getAdvisoryLog,
  markActionTaken,
  clearAdvisoryLog,
  type AdvisoryEntry,
} from "../lib/advisoryLog";
import { useToast } from "../components/ui/Toast";

function formatDate(iso: string): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso || "—";
    return d.toLocaleDateString(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso || "—";
  }
}

function AdvisoryListItem({ entry, onMarkDone }: { entry: AdvisoryEntry; onMarkDone: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false);
  const isCrop = entry.type === "crop";
  const data = isCrop ? entry.crop : entry.disease;
  const at = entry?.at ?? new Date().toISOString();
  const summary = entry?.summary ?? "No summary";

  return (
    <Card variant="glass" className="p-4 mb-3 overflow-hidden">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="mono-icon text-lg" aria-hidden>{isCrop ? "🌾" : "🔬"}</span>
            <span className="text-small font-medium text-surface-base">
              {isCrop ? "Crop Recommendation" : "Disease Detection"}
            </span>
            <span className="text-small text-surface-muted">{formatDate(at)}</span>
          </div>
          <p className="text-body text-surface-muted">{summary}</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!entry.actionTaken && (
            <Button variant="secondary" size="sm" onClick={() => onMarkDone(entry.id)}>
              Mark done
            </Button>
          )}
          <button
            type="button"
            className="tap-target min-h-0 py-1 px-2 text-small text-accent-dim rounded-full border border-glass-border/60 bg-white/5 hover:bg-white/10"
            onClick={() => setExpanded((e) => !e)}
            aria-expanded={expanded}
          >
            {expanded ? "Less" : "Details"}
          </button>
        </div>
      </div>
      {entry.actionTaken && entry.actionTakenAt && (
        <p className="text-small text-green-400 mt-2">✓ Action taken {formatDate(entry.actionTakenAt)}</p>
      )}
      {expanded && data && (
        <div className="mt-4 pt-4 border-t border-glass-border space-y-3 text-small text-surface-muted">
          {typeof data.explanation === "string" && data.explanation && <p>{data.explanation}</p>}
          {isCrop && Array.isArray(entry.crop?.action_plan) && entry.crop.action_plan.length > 0 && (
            <div>
              <strong className="text-surface-base">Action plan</strong>
              <ul className="list-disc list-inside mt-1 space-y-0.5">{entry.crop.action_plan.map((s, i) => <li key={i}>{String(s)}</li>)}</ul>
            </div>
          )}
          {!isCrop && Array.isArray(entry.disease?.treatment) && entry.disease.treatment.length > 0 && (
            <div>
              <strong className="text-surface-base">Treatment</strong>
              <ul className="list-disc list-inside mt-1 space-y-0.5">{entry.disease.treatment.map((t, i) => <li key={i}>{String(t)}</li>)}</ul>
            </div>
          )}
          {!isCrop && Array.isArray(entry.disease?.prevention) && entry.disease.prevention.length > 0 && (
            <div>
              <strong className="text-surface-base">Prevention</strong>
              <ul className="list-disc list-inside mt-1 space-y-0.5">{entry.disease.prevention.map((p, i) => <li key={i}>{String(p)}</li>)}</ul>
            </div>
          )}
          {Array.isArray(data.warnings) && data.warnings.length > 0 && (
            <div className="text-amber-400">
              <strong>Warnings</strong>
              <ul className="list-disc list-inside mt-1">{data.warnings.map((w, i) => <li key={i}>{String(w)}</li>)}</ul>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

export default function FarmLogs() {
  const location = useLocation();
  const [log, setLog] = useState<AdvisoryEntry[]>(() => {
    try {
      return getAdvisoryLog();
    } catch {
      return [];
    }
  });
  const { addToast } = useToast();

  useEffect(() => {
    try {
      setLog(getAdvisoryLog());
    } catch {
      setLog([]);
    }
  }, [location.pathname]);

  const handleMarkDone = (id: string) => {
    try {
      markActionTaken(id);
      setLog(getAdvisoryLog());
      addToast("Marked as done", "success");
    } catch {
      addToast("Could not update log", "error");
    }
  };

  const handleClear = () => {
    if (typeof window !== "undefined" && window.confirm("Clear all advisory logs? This cannot be undone.")) {
      clearAdvisoryLog();
      setLog([]);
      addToast("Log cleared", "info");
    }
  };

  const pastAdvices = useMemo(() => log, [log]);
  const actionsTaken = useMemo(() => log.filter((e) => e.actionTaken), [log]);

  return (
    <>
      <h1 className="text-heading font-semibold mb-2">Farm Logs</h1>
      <p className="text-body text-surface-muted mb-6">
        Past advices, actions taken, and yield notes. Data is stored locally. Backend sync when MongoDB is configured.
      </p>

      {/* Past advices */}
      <section aria-labelledby="past-advices-heading" className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <h2 id="past-advices-heading" className="text-lg font-semibold text-surface-base">
            Past advices
          </h2>
          {pastAdvices.length > 0 && (
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setLog(getAdvisoryLog())}>
                Refresh
              </Button>
              <Button variant="ghost" size="sm" onClick={handleClear}>
                Clear all
              </Button>
            </div>
          )}
        </div>
        {pastAdvices.length === 0 ? (
          <Card variant="glass" className="p-8 text-center">
            <span className="mono-icon text-5xl block mb-4" aria-hidden>📋</span>
            <CardTitle className="mb-2">No logs yet</CardTitle>
            <CardContent className="mb-4">
              After you use Crop Recommendation or Disease Detection, your advisories will appear here. Try getting a recommendation or uploading a leaf image.
            </CardContent>
            <div className="flex flex-wrap gap-3 justify-center">
              <Link to="/crop">
                <Button>Get crop recommendation</Button>
              </Link>
              <Link to="/disease">
                <Button variant="secondary">Detect disease</Button>
              </Link>
            </div>
          </Card>
        ) : (
          <div className="space-y-0">
            {pastAdvices.map((entry) => (
              <AdvisoryListItem key={entry.id} entry={entry} onMarkDone={handleMarkDone} />
            ))}
          </div>
        )}
      </section>

      {/* Actions taken */}
      <section aria-labelledby="actions-taken-heading" className="mb-8">
        <h2 id="actions-taken-heading" className="text-lg font-semibold text-surface-base mb-4">
          Actions taken
        </h2>
        {actionsTaken.length === 0 ? (
          <Card variant="glass" className="p-6">
            <CardContent className="text-small text-surface-muted">
              No actions marked as done yet. Use &quot;Mark done&quot; on any advisory above when you&apos;ve followed the steps.
            </CardContent>
          </Card>
        ) : (
          <ul className="space-y-2">
            {actionsTaken.map((entry) => (
              <li key={entry.id}>
                <Card variant="bordered" className="p-3">
                  <span className="text-small text-green-400">✓</span>{" "}
                  <span className="text-small text-surface-muted">{entry.summary}</span>{" "}
                  <span className="text-small text-surface-muted">— {formatDate(entry.actionTakenAt ?? entry.at ?? "")}</span>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Yield notes (Phase 2) */}
      <section aria-labelledby="yield-notes-heading">
        <h2 id="yield-notes-heading" className="text-lg font-semibold text-surface-base mb-4">
          Yield notes
        </h2>
        <Card variant="glass" className="p-6">
          <CardContent className="text-small text-surface-muted">
            Yield estimates and harvest notes coming soon.
          </CardContent>
        </Card>
      </section>
    </>
  );
}
