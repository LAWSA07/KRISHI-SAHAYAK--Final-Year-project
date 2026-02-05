import type { DiseaseDetectionOutput } from "../../api/client";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/Card";
import Button from "../ui/Button";
import { cn } from "../../lib/cn";

export interface DiseaseResultProps {
  result: DiseaseDetectionOutput;
  onRetry?: () => void;
  onExpert?: () => void;
  className?: string;
}

export function DiseaseResult({ result, onRetry, onExpert, className }: DiseaseResultProps) {
  const confidencePct = Math.round(result.confidence * 100);
  const isLowConfidence = result.confidence < 0.6;

  return (
    <div className={cn("space-y-4 animate-slide-up", className)}>
      <Card variant="strong" className="p-4">
        <CardHeader>
          <CardTitle className="text-accent-dim">Detected: {result.disease}</CardTitle>
          <div className="mt-2 flex items-center gap-3">
            <div className="flex-1">
              <div className="flex justify-between text-small text-surface-muted mb-1">
                <span>Confidence</span>
                <span>{confidencePct}%</span>
              </div>
              <div
                className={cn(
                  "h-3 w-full overflow-hidden rounded-full",
                  isLowConfidence ? "bg-amber-500/20" : "bg-accent/20"
                )}
                role="progressbar"
                aria-valuenow={confidencePct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Prediction confidence"
              >
                <div
                  className={cn(
                    "h-full transition-all duration-fast",
                    isLowConfidence ? "bg-amber-500" : "bg-accent"
                  )}
                  style={{ width: `${confidencePct}%` }}
                />
              </div>
            </div>
          </div>
        </CardHeader>

        {result.warnings && result.warnings.length > 0 && (
          <div className="mt-3 rounded-card bg-amber-500/10 border border-amber-500/30 p-3 text-small text-amber-200" role="alert">
            {result.warnings.map((w, i) => (
              <p key={i} className="flex items-center gap-2">
                <span className="mono-icon" aria-hidden>⚠</span> {w}
              </p>
            ))}
          </div>
        )}

        {isLowConfidence && (onRetry || onExpert) && (
          <div className="mt-3 flex flex-wrap gap-2">
            <p className="w-full text-small text-surface-muted">For better results:</p>
            {onRetry && (
              <Button variant="secondary" size="sm" onClick={onRetry}>
                Upload clearer image
              </Button>
            )}
            {onExpert && (
              <Button variant="ghost" size="sm" onClick={onExpert}>
                Send to expert
              </Button>
            )}
          </div>
        )}

        {result.explanation && (
          <CardContent className="mt-3 text-body">{result.explanation}</CardContent>
        )}

        {result.treatment && result.treatment.length > 0 && (
          <div className="mt-4">
            <h4 className="text-small font-semibold text-surface-base mb-2">Treatment</h4>
            <ul className="list-disc list-inside space-y-1 text-body text-surface-muted">
              {result.treatment.map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ul>
          </div>
        )}

        {result.prevention && result.prevention.length > 0 && (
          <div className="mt-4">
            <h4 className="text-small font-semibold text-surface-base mb-2">Prevention</h4>
            <ul className="list-disc list-inside space-y-1 text-body text-surface-muted">
              {result.prevention.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          </div>
        )}

        {typeof window !== "undefined" && window.speechSynthesis && (
          <button
            type="button"
            onClick={() => {
              const pct = Math.round(result.confidence * 100);
              const firstLine = result.explanation?.split(/[.!?]/)[0] || result.treatment?.[0] || "";
              const summary = `Detected: ${result.disease}. Confidence ${pct} percent. ${firstLine}`.trim();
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
    </div>
  );
}

export default DiseaseResult;
