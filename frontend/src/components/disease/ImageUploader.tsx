import { useState, useRef } from "react";
import { Upload } from "../ui/Upload";
import { cn } from "../../lib/cn";

export interface ImageUploaderProps {
  onFile: (file: File) => void;
  loading?: boolean;
  previewUrl?: string | null;
  className?: string;
}

export function ImageUploader({ onFile, loading, previewUrl, className }: ImageUploaderProps) {
  const [progress, setProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    setProgress(0);
    const interval = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) {
          clearInterval(interval);
          return 100;
        }
        return p + 10;
      });
    }, 80);
    setTimeout(() => {
      clearInterval(interval);
      setProgress(100);
      onFile(file);
    }, 400);
  };

  return (
    <div className={cn("space-y-4", className)}>
      <Upload
        accept="image/*"
        onFile={handleFile}
        disabled={loading}
        label="Upload leaf image"
        className="upload-leaf"
      />
      {loading && (
        <div className="card-glass p-4" role="status" aria-live="polite">
          <p className="text-small text-surface-muted mb-2">Analyzing image…</p>
          <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full bg-accent transition-all duration-fast"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}
      {previewUrl && !loading && (
        <div className="card-glass overflow-hidden p-2">
          <img
            src={previewUrl}
            alt="Leaf preview"
            className="mx-auto max-h-64 w-auto rounded-card object-contain"
          />
        </div>
      )}
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="sr-only"
        id="leaf-upload"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = "";
        }}
      />
    </div>
  );
}

export default ImageUploader;
