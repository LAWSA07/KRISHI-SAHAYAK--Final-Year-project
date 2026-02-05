import { useState } from "react";
import { ImageUploader } from "../components/disease/ImageUploader";
import { DiseaseResult } from "../components/disease/DiseaseResult";
import { DiseaseResultSkeleton } from "../components/ui/Skeleton";
import { useDetectDisease } from "../hooks/useUpload";
import { useToast } from "../components/ui/Toast";
import { addDiseaseAdvisory } from "../lib/advisoryLog";

export default function DiseaseDetect() {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const detect = useDetectDisease();
  const { addToast } = useToast();

  const handleFile = (file: File) => {
    setPreviewUrl(URL.createObjectURL(file));
    detect.mutate(file, {
      onSuccess: (out) => {
        addDiseaseAdvisory({
          disease: out.disease,
          confidence: out.confidence,
          explanation: out.explanation,
          treatment: out.treatment,
          prevention: out.prevention,
          warnings: out.warnings,
        });
      },
      onError: (err) => addToast(err instanceof Error ? err.message : "Request failed", "error"),
    });
  };

  const handleRetry = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    detect.reset();
  };

  return (
    <>
      <h1 className="text-heading font-semibold mb-2">Disease Detection</h1>
      <p className="text-body text-surface-muted mb-6">
        Upload a leaf image. We resize and analyze it; CNN detects disease and AI explains treatment & prevention. For low confidence we suggest a clearer image or expert.
      </p>

      <ImageUploader
        onFile={handleFile}
        loading={detect.isPending}
        previewUrl={previewUrl}
        className="mb-6"
      />

      {detect.isPending && <DiseaseResultSkeleton />}

      {detect.isError && (
        <div className="card-glass border border-red-500/50 p-4 mb-4 text-red-400 text-small">
          {detect.error instanceof Error ? detect.error.message : "Request failed"}
        </div>
      )}

      {!detect.isPending && detect.data && (
        <DiseaseResult
          result={detect.data}
          onRetry={handleRetry}
          onExpert={() => addToast("Expert consultation coming soon.", "info")}
        />
      )}
    </>
  );
}
